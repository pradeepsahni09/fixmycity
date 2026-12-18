"""Step 3: Python FastAPI + Gemini Vision AI Civic Issue Detector."""
import os
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import google.generativeai as genai

app = FastAPI(title="CivicFix AI Detection API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))

DEPARTMENT_MAP = {
    "Road Pothole": "Road Department",
    "Garbage": "Sanitation Department",
    "Water Leakage": "Water Department",
    "Broken Street Light": "Electricity Department",
}

@app.post("/api/detect-issue")
async def detect_issue(photo: UploadFile = File(...)):
    img_bytes = await photo.read()
    model = genai.GenerativeModel("gemini-2.5-flash")
    prompt = (
        "Classify the civic problem in this photo into exactly ONE of these four labels: "
        "Road Pothole, Garbage, Water Leakage, Broken Street Light. Return only the label."
    )
    response = model.generate_content([prompt, {"mime_type": photo.content_type or "image/jpeg", "data": img_bytes}])
    category = response.text.strip()
    if category not in DEPARTMENT_MAP:
        category = "Road Pothole"
    return {"category": category, "department": DEPARTMENT_MAP[category]}
