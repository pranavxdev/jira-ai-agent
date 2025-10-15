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
