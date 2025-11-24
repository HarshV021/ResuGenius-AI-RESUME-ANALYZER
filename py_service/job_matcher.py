import re
from collections import Counter

def simple_text_similarity(text1, text2):
    
    words1 = set(re.findall(r'\b\w+\b', text1.lower()))
    words2 = set(re.findall(r'\b\w+\b', text2.lower()))
    
    if not words1 or not words2:
        return 0.0
    
    intersection = len(words1.intersection(words2))
    union = len(words1.union(words2))
    
    return intersection / union if union > 0 else 0.0

def compute_job_match(parsed_resume: dict, job_description: str):
    resume_text = parsed_resume.get("text","")
    if not resume_text.strip():
        return 0.0, []
    
    # Simple similarity calculation
    sim = simple_text_similarity(resume_text, job_description)
    
    
    resume_skills = set([s.lower() for s in parsed_resume.get("skills",[])])
    
    # Common tech skills to check for
    common_skills = ["python","java","docker","kubernetes","aws","gcp","react","node","nlp","tensorflow",
                     "pytorch","sql","machine learning","deep learning","fastapi","flask","streamlit",
                     "javascript","typescript","html","css","mongodb","postgresql","mysql","git",
                     "agile","scrum","api","rest","microservices","cloud","azure","linux","windows"]
    
    jd_lower = job_description.lower()
    missing = [s for s in common_skills if (s in jd_lower and s not in resume_skills)]
    
    return sim, missing
