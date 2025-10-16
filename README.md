`README.md`

---

# **🤖 AI-POWERED JIRA AGENT: Automated Story & Test Case Generation**

This project delivers an intelligent agent built on a modern full-stack architecture, designed to instantly generate structured User Stories and Test Cases from a Jira Epic or simple text input.

---

## **1. Project Overview & Architecture**

The system is a decoupled application using the industry's most robust tools.

| Layer | Technology | Simple Role | Key Strength |
| :--- | :--- | :--- | :--- |
| **Backend (API)** | **Python (FastAPI)** | The **Orchestrator**. Manages security, data flow, and calls the AI. | High speed and reliable data validation. |
| **AI Engine** | **Google Gemini 2.5 Flash** | The **Brain**. Performs Prompt Engineering to ensure a strict, high-quality JSON output. | Unmatched reliability for structured generation. |
| **Frontend (UI)** | **React & TailwindCSS** | The **Presentation**. Provides a clean, professional user interface. | Clean, modern design and responsive performance. |

---

## **2. Setup and Execution Guide**

This project requires a dual-terminal setup. **All API keys must be provided via the secure `.env` file.**

### **2.1. Prerequisites**

*   **Python 3.9+** (Backend)
*   **Node.js & npm** (Frontend)
*   **Jira & Gemini API Keys** (These are the critical credentials).

### **2.2. Secure Configuration (Start Here!)**

1.  Navigate to the **`backend`** directory.
2.  Create a file named **`.env`** and fill it with your credentials.

    ```dotenv
    # backend/.env (Fill in your actual values)
    
    # --- JIRA API CONFIGURATION (For Live Epic Fetching) ---
    JIRA_URL="https://your-domain.atlassian.net"
    JIRA_USER_EMAIL="your-email@domain.com"
    JIRA_API_TOKEN="YOUR_JIRA_API_TOKEN_HERE"

    # --- GEMINI API CONFIGURATION (For AI Generation) --- (IMPORTANT: Without this the AI won't work)
    GEMINI_API_KEY="YOUR_GOOGLE_GEMINI_API_KEY_HERE"
    ```

### **2.3. Terminal 1: Backend Setup & Run (FastAPI)**

*(This terminal runs the API server on port 8000)*

1.  **Navigate to `backend`** and activate your virtual environment:
    ```bash
    cd backend
    python -m venv venv
    source venv/bin/activate  # Windows: .\venv\Scripts\activate
    ```
2.  **Install Dependencies:**
    ```bash
    pip install -r requirements.txt
    ```
3.  **Start the API Server:**
    ```bash
    py main.py
    ```

### **2.4. Terminal 2: Frontend Setup & Run (React)**

*(This terminal runs the user interface on its own port)*

1.  Navigate to **`frontend`**:
    ```bash
    cd frontend
    ```
2.  Install Dependencies:
    ```bash
    npm install
    ```
3.  **Start the UI Server:**
    ```bash
    npm run dev
    ```
    *(Open the URL provided by this command (e.g., http://localhost:5173) in your browser.)*

---

## **3. Demonstration Features**

The application successfully implements the required **dual-input** functionality:

| Feature Demonstrated | Input Mode | Technical Action |
| :--- | :--- | :--- |
| **Live Integration** | **Jira Epic Key** | Backend uses the live JIRA API to fetch the Epic, ensuring dynamic, real-world data is used. |
| **AI Generation** | **Manual Input** | Bypasses the JIRA API, allowing the user to paste any text and verify the AI's ability to generate structured output from scratch. |
| **Structured Output** | (Results Table) | The AI's JSON output is strictly validated by FastAPI's Pydantic models before being displayed. |
