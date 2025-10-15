from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
import requests
import json
import re
import os 
from dotenv import load_dotenv 
from google import genai
from google.genai import types
from google.genai.errors import APIError

# Load environment variables (Must be at the top)
load_dotenv() 

app = FastAPI(title="AI Jira Agent")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- LLM CONFIGURATION & LOADING (Gemini) ---
GEMINI_MODEL_NAME = "gemini-2.5-flash"

print(f"Initializing Gemini Client with model {GEMINI_MODEL_NAME}...")
try:
    # Client reads GEMINI_API_KEY from environment variable
    if not os.getenv("GEMINI_API_KEY"):
        raise ValueError("GEMINI_API_KEY environment variable not set.")
        
    gemini_client = genai.Client()
    print("Gemini Client initialized successfully!")
except Exception as e:
    print(f"CRITICAL ERROR: Failed to initialize Gemini Client. Error: {e}")
    gemini_client = None

# --- SERVER-SIDE JIRA CONFIGURATION ---
SERVER_JIRA_URL = os.getenv("JIRA_URL")
SERVER_JIRA_EMAIL = os.getenv("JIRA_USER_EMAIL")
SERVER_JIRA_TOKEN = os.getenv("JIRA_API_TOKEN")

# --- Pydantic Models ---
class EpicInput(BaseModel):
    epic_key: Optional[str] = None
    manual_input: Optional[str] = None

class TestCase(BaseModel):
    test_case_id: str = Field(..., description="Unique ID: TC-X.Y")
    preconditions: str
    test_steps: str
    expected_results: str

class UserStory(BaseModel):
    title: str = Field(..., description="Concise user story title (As a user...)")
    description: str
    acceptance_criteria: str
    story_points: int
    test_cases: List[TestCase] 

class GenerationResponse(BaseModel):
    epic_summary: str
    user_stories: List[UserStory]


# --- JIRA UTILITIES --- 

def extract_text_from_adf(adf_content: dict) -> str:
    """Extract plain text from Atlassian Document Format"""
    text_parts = []
    def traverse(node):
        if isinstance(node, dict):
            if node.get('type') == 'text':
                text_parts.append(node.get('text', ''))
            if 'content' in node:
                for child in node['content']:
                    traverse(child)
        elif isinstance(node, list):
            for item in node:
                traverse(item)
    traverse(adf_content)
    return ' '.join(text_parts)

def extract_epic_from_jira(epic_key: str) -> Dict[str, str]:
    """Fetch epic details from Jira using server-side credentials."""
    try:
        if not all([SERVER_JIRA_URL, SERVER_JIRA_EMAIL, SERVER_JIRA_TOKEN]):
            raise ValueError("Jira server credentials not set in environment (SERVER-SIDE).")

        url = f"{SERVER_JIRA_URL}/rest/api/3/issue/{epic_key}"
        auth = (SERVER_JIRA_EMAIL, SERVER_JIRA_TOKEN)
        headers = {"Accept": "application/json"}
        
        response = requests.get(url, headers=headers, auth=auth)
        response.raise_for_status()
        
        issue = response.json()
        summary = issue['fields']['summary']
        description = issue['fields'].get('description', '')
        
        if isinstance(description, dict):
            description = extract_text_from_adf(description)
        
        return {"summary": summary, "description": description}
    
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=response.status_code if 'response' in locals() else 500, 
                            detail=f"Jira API Error: {str(e)} - Check backend .env settings.")



# --- AI GENERATION (Gemini Logic) ---
def generate_stories_and_tests_gemini(epic_summary: str, epic_description: str) -> List[UserStory]:
    """Generate ALL structured output using Gemini in a single API call."""
    if gemini_client is None:
         raise HTTPException(status_code=503, detail="Gemini Client failed to load on startup.")

    # 1. Define the STRICT output schema required 
    json_schema_definition = {
        "type": "object",
        "properties": {
            "user_stories": {
                "type": "array",
                "description": "List of 4 generated User Stories.",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string", "description": "Concise user story title (As a [user], I want...)"},
                        "description": {"type": "string", "description": "Detailed description of the user story's goal."},
                        "acceptance_criteria": {"type": "string", "description": "Acceptance criteria in Given/When/Then format. Use '\\n' for line breaks."},
                        "story_points": {"type": "integer", "description": "Story points estimate (1, 2, 3, 5, or 8)."},
                        "test_cases": {
                            "type": "array",
                            "description": "List of 2 test cases for this story.",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "test_case_id": {"type": "string", "description": "Unique ID: TC-X.Y (e.g., TC-1.1)"},
                                    "preconditions": {"type": "string", "description": "Preconditions needed to test."},
                                    "test_steps": {"type": "string", "description": "Numbered steps for testing. Use '\\n' for line breaks."},
                                    "expected_results": {"type": "string", "description": "Expected outcome. Use '\\n' for line breaks."}
                                },
                                "required": ["test_case_id", "preconditions", "test_steps", "expected_results"]
                            }
                        }
                    },
                    "required": ["title", "description", "acceptance_criteria", "story_points", "test_cases"]
                }
            }
        },
        "required": ["user_stories"]
    }

    # 2. Construct the Prompt
    system_prompt = (
        "You are an expert Agile Business Analyst and Test Engineer. Your ONLY task is to break down the Epic "
        "into exactly 4 User Stories and generate 2 detailed test cases for EACH story. "
        "You must output ONLY a valid JSON object that strictly adheres to the provided schema."
    )
    
    user_prompt = (
        f"Epic Title: {epic_summary}\n"
        f"Epic Description: {epic_description}\n"
        f"Generate the output now. User Story descriptions must use the 'As a [user], I want [action]' format."
    )

    # 3. Generate Content
    try:
        response = gemini_client.models.generate_content(
            model=GEMINI_MODEL_NAME,
            contents=[user_prompt],
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json", # CRITICAL: Enforce JSON output
                response_schema=json_schema_definition, # Provide the schema
                temperature=0.5
            )
        )

        data = json.loads(response.text)

        if not isinstance(data.get('user_stories'), list):
            raise ValueError("Gemini output missing 'user_stories' list.")
            
        final_stories = [UserStory(**story_data) for story_data in data['user_stories']]
        
        return final_stories

    except APIError as e:
        raise HTTPException(status_code=500, detail=f"Gemini API Error: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini Generation Failed: {str(e)}")



# --- API ENDPOINTS ---
@app.get("/health")
def health_check():
    return {"status": "healthy", "model": GEMINI_MODEL_NAME}

@app.post("/generate", response_model=GenerationResponse)
async def generate_stories_and_tests(input_data: EpicInput):
    """Main endpoint to generate user stories and test cases"""
    
    if gemini_client is None:
         raise HTTPException(status_code=503, detail="AI Model is not ready/failed to load on startup.")

    # 1. Get epic text
    if input_data.epic_key:
        # Use server-side credentials
        epic_data = extract_epic_from_jira(input_data.epic_key)
        epic_summary = epic_data['summary']
        epic_description = epic_data['description']
    elif input_data.manual_input:
        epic_summary = "Manual Epic Input"
        epic_description = input_data.manual_input
    else:
        raise HTTPException(status_code=400, detail="Provide either epic_key or manual_input")
    
    # 2. Call the Gemini Generator
    print("Generating user stories and test cases with Gemini...")
    user_stories = generate_stories_and_tests_gemini(epic_summary, epic_description)
    
    return GenerationResponse(
        epic_summary=epic_summary,
        user_stories=user_stories
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
