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

# --- SERVER-SIDE JIRA CONFIGURATION ---
SERVER_JIRA_URL = os.getenv("JIRA_URL")
SERVER_JIRA_EMAIL = os.getenv("JIRA_USER_EMAIL")
SERVER_JIRA_TOKEN = os.getenv("JIRA_API_TOKEN")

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
