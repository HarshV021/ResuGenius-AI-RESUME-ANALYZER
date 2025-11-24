import os
from typing import Dict, List, Tuple
from dotenv import load_dotenv

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GEN_MODEL_NAME = os.getenv("GEN_MODEL_NAME", "gemini-1.5-pro")

def analyze_ats_with_ai(parsed_resume: dict) -> dict:
    """ Advanced ATS analysis"""
  
    if not GOOGLE_API_KEY:
        return _basic_ats_analysis(parsed_resume)
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=GOOGLE_API_KEY)
        model = genai.GenerativeModel(GEN_MODEL_NAME)
        
        resume_text = parsed_resume.get("text", "")
        
        prompt = f"""Analyze this resume for ATS (Applicant Tracking System) compatibility.

Resume Content:
{resume_text[:3000]}

Provide a detailed analysis in this EXACT JSON format:
{{
  "overall_score": <number 0-100>,
  "contact_score": <number 0-100>,
  "formatting_score": <number 0-100>,
  "keywords_score": <number 0-100>,
  "experience_score": <number 0-100>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "suggestions": [
    "specific improvement 1",
    "specific improvement 2",
    "specific improvement 3"
  ],
  "missing_keywords": ["keyword1", "keyword2"],
  "recommended_sections": ["section1", "section2"]
}}

Be specific and actionable. Focus on ATS optimization."""

        response = model.generate_content(prompt)
        result_text = response.text if hasattr(response, "text") else str(response)
        
        # Parse JSON from response
        import json
        import re
        
        json_match = re.search(r'\{[\s\S]*\}', result_text)
        if json_match:
            analysis = json.loads(json_match.group())
            return analysis
        else:
            return _basic_ats_analysis(parsed_resume)
            
    except Exception as e:
        print(f"AI ATS analysis failed: {e}")
        return _basic_ats_analysis(parsed_resume)


def analyze_job_match_with_ai(parsed_resume: dict, job_description: str) -> dict:
    """
    Advanced job matching
    """
    if not GOOGLE_API_KEY:
        return _basic_job_match(parsed_resume, job_description)
    
    try:
        import google.generativeai as genai
        from google.api_core import exceptions
        import socket
        
        
        socket.setdefaulttimeout(15)
        
        genai.configure(api_key=GOOGLE_API_KEY)
        
        
        model_name = GEN_MODEL_NAME if GEN_MODEL_NAME else "gemini-2.5-flash"
        model = genai.GenerativeModel(model_name)
        
        
        resume_text = parsed_resume.get("text", "")[:1500] 
        jd_text = job_description[:1000] 
        
        prompt = f"""Quick resume-job match analysis.

RESUME:
{resume_text}

JOB:
{jd_text}

Return ONLY JSON:
{{
  "match_score": <0-100>,
  "matching_skills": ["skill1", "skill2"],
  "missing_skills": ["skill1", "skill2"],
  "recommendations": ["rec1", "rec2"],
  "strengths": ["strength1", "strength2"]
}}"""

        response = model.generate_content(
            prompt,
            request_options={'timeout': 12}
        )
        result_text = response.text if hasattr(response, "text") else str(response)
        
        import json
        import re
        json_match = re.search(r'\{[\s\S]*\}', result_text)
        if json_match:
            analysis = json.loads(json_match.group())
        
            analysis.setdefault('match_score', 50)
            analysis.setdefault('matching_skills', [])
            analysis.setdefault('missing_skills', [])
            analysis.setdefault('recommendations', [])
            analysis.setdefault('strengths', [])
            return analysis
        else:
            print("No JSON found in AI response")
            return _basic_job_match(parsed_resume, job_description)
            
    except Exception as e:
        print(f"AI job match failed: {e}")
        import traceback
        print(traceback.format_exc())
        return _basic_job_match(parsed_resume, job_description)


def get_improvement_suggestions(parsed_resume: dict) -> dict:
    """
    Get comprehensive improvement suggestions
    """
    if not GOOGLE_API_KEY:
        return _basic_improvements(parsed_resume)
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=GOOGLE_API_KEY)
        model = genai.GenerativeModel(GEN_MODEL_NAME)
        
        resume_text = parsed_resume.get("text", "")[:3000]
        
        prompt = f"""Analyze this resume and provide comprehensive improvement suggestions.

RESUME:
{resume_text}

Provide detailed suggestions in this EXACT JSON format:
{{
  "overall_assessment": "Brief 2-3 sentence summary",
  "critical_issues": [
    "Critical issue 1 that must be fixed",
    "Critical issue 2"
  ],
  "section_feedback": {{
    "contact": "Specific feedback about contact section",
    "summary": "Feedback about summary/objective",
    "experience": "Feedback about experience section",
    "education": "Feedback about education",
    "skills": "Feedback about skills section"
  }},
  "quick_wins": [
    "Easy fix 1 that will improve resume quickly",
    "Easy fix 2"
  ],
  "content_improvements": [
    "Add quantifiable achievements (numbers, percentages)",
    "Specific content improvement"
  ],
  "formatting_tips": [
    "Formatting tip 1",
    "Formatting tip 2"
  ],
  "action_items": [
    "Action item 1: what to do",
    "Action item 2: what to do"
  ]
}}

Be specific and actionable."""

        response = model.generate_content(prompt)
        result_text = response.text if hasattr(response, "text") else str(response)
        
        import json
        import re
        json_match = re.search(r'\{[\s\S]*\}', result_text)
        if json_match:
            return json.loads(json_match.group())
        else:
            return _basic_improvements(parsed_resume)
            
    except Exception as e:
        print(f"AI improvements failed: {e}")
        return _basic_improvements(parsed_resume)


# Fallback functions for when AI is not available
def _basic_ats_analysis(parsed_resume: dict) -> dict:
    """Basic ATS analysis without AI"""
    score = 0
    suggestions = []
    weaknesses = []
    strengths = []
    
    
    if parsed_resume.get("email"):
        score += 15
        strengths.append("Contact email present")
    else:
        weaknesses.append("Missing email address")
        suggestions.append("Add a professional email address")
    
    if parsed_resume.get("phone"):
        score += 15
        strengths.append("Phone number present")
    else:
        weaknesses.append("Missing phone number")
        suggestions.append("Add phone number for contact")
    
    
    skills = parsed_resume.get("skills", [])
    if len(skills) >= 5:
        score += 20
        strengths.append(f"{len(skills)} technical skills listed")
    else:
        weaknesses.append("Limited skills listed")
        suggestions.append("Add more relevant technical skills")
    
    
    if parsed_resume.get("experience"):
        score += 25
        strengths.append("Work experience section present")
    else:
        weaknesses.append("No work experience section")
        suggestions.append("Add detailed work experience")
    
    
    if parsed_resume.get("education"):
        score += 15
        strengths.append("Education section present")
    else:
        suggestions.append("Add education background")
    
    
    word_count = len(parsed_resume.get("text", "").split())
    if word_count >= 200:
        score += 10
    else:
        weaknesses.append("Resume is too short")
        suggestions.append("Expand resume with more details")
    
    return {
        "overall_score": min(score, 100),
        "contact_score": 85 if parsed_resume.get("email") and parsed_resume.get("phone") else 40,
        "formatting_score": 75,
        "keywords_score": min(len(skills) * 10, 100),
        "experience_score": 80 if parsed_resume.get("experience") else 30,
        "strengths": strengths or ["Resume has basic structure"],
        "weaknesses": weaknesses or ["Consider adding more details"],
        "suggestions": suggestions or ["Expand each section with more details"],
        "missing_keywords": ["project management", "leadership", "team collaboration"],
        "recommended_sections": ["Summary", "Certifications", "Projects"]
    }


def _basic_job_match(parsed_resume: dict, job_description: str) -> dict:
    """Basic job matching without AI"""
    try:
        from job_matcher import compute_job_match
        score, missing = compute_job_match(parsed_resume, job_description)
    except Exception as e:
        print(f"Basic job match failed: {e}")
        score = 0.5
        missing = []
    
    skills = parsed_resume.get("skills", [])
    
    return {
        "match_score": int(score * 100),
        "matching_skills": skills[:5] if skills else [],
        "missing_skills": missing[:5] if missing else [],
        "matching_experience": ["Relevant experience found"],
        "experience_gaps": ["Consider adding more specific achievements"],
        "recommendations": [
            "Tailor your resume to include keywords from job description",
            "Quantify your achievements with numbers and metrics",
            "Highlight relevant projects and technologies"
        ],
        "keyword_optimization": missing[:3] if missing else [],
        "strengths": ["Good skill set" if skills else "Add more skills", "Relevant experience"],
        "improvement_priority": [
            f"Add missing skill: {missing[0]}" if missing else "Focus on quantifiable achievements",
            "Include specific technologies mentioned in job description"
        ]
    }


def _basic_improvements(parsed_resume: dict) -> dict:
    """Basic improvements without AI"""
    return {
        "overall_assessment": "Your resume has a good foundation but could be enhanced with more specific achievements and quantifiable results.",
        "critical_issues": [
            "Add quantifiable achievements (e.g., 'Increased sales by 25%')",
            "Ensure all sections are complete with relevant information"
        ],
        "section_feedback": {
            "contact": "Ensure email and phone are professional and visible",
            "summary": "Add a professional summary at the top",
            "experience": "Use action verbs and quantify achievements",
            "education": "Include graduation dates and relevant coursework",
            "skills": "Organize skills by category (Technical, Soft Skills)"
        },
        "quick_wins": [
            "Add numbers and percentages to your achievements",
            "Use strong action verbs (Led, Developed, Achieved)",
            "Ensure consistent formatting throughout"
        ],
        "content_improvements": [
            "Add specific project outcomes and business impact",
            "Include relevant certifications and training",
            "Highlight leadership and team collaboration"
        ],
        "formatting_tips": [
            "Keep resume to 1-2 pages",
            "Use clear section headings",
            "Maintain consistent font and spacing"
        ],
        "action_items": [
            "Review each bullet point and add specific metrics",
            "Tailor resume to target job description",
            "Proofread for grammar and spelling errors"
        ]
    }


def search_jobs_with_ai(parsed_resume: dict) -> list:
    """
    job search based on resume profile
   
    """
    if not GOOGLE_API_KEY:
        return _basic_job_search(parsed_resume)
    
    try:
        import google.generativeai as genai
        import socket
        socket.setdefaulttimeout(15)
        
        genai.configure(api_key=GOOGLE_API_KEY)
        model_name = GEN_MODEL_NAME if GEN_MODEL_NAME else "gemini-1.5-pro"
        model = genai.GenerativeModel(model_name)
        
        resume_text = parsed_resume.get("text", "")[:2000]
        skills = parsed_resume.get("skills", [])
        
        prompt = f"""Based on this resume profile, suggest 5 relevant job opportunities.

RESUME SUMMARY:
{resume_text}

SKILLS: {', '.join(skills[:10])}

For each job, provide a realistic opportunity that matches this profile. Return ONLY JSON array:
[
  {{
    "title": "Job Title",
    "company": "Company Type/Industry",
    "location": "Location",
    "description": "2-3 sentence description of why this matches",
    "match_score": 85,
    "required_skills": ["skill1", "skill2", "skill3"]
  }}
]

Make jobs realistic and specific. Include match scores 70-95."""

        response = model.generate_content(
            prompt,
            request_options={'timeout': 15}
        )
        result_text = response.text if hasattr(response, "text") else str(response)
        
        import json
        import re
        # Find JSON array in response
        json_match = re.search(r'\[[\s\S]*\]', result_text)
        if json_match:
            jobs = json.loads(json_match.group())
            return jobs[:5]
        else:
            print("No JSON found in AI response")
            return _basic_job_search(parsed_resume)
            
    except Exception as e:
        print(f"AI job search failed: {e}")
        import traceback
        print(traceback.format_exc())
        return _basic_job_search(parsed_resume)


def _basic_job_search(parsed_resume: dict) -> list:
    """Basic job search without AI"""
    skills = parsed_resume.get("skills", [])
    
    # Generate job suggestions based on skills
    tech_keywords = ["python", "java", "javascript", "react", "node", "sql", "aws", "docker"]
    business_keywords = ["marketing", "sales", "analyst", "manager", "strategy"]
    
    job_titles = []
    
    if any(skill.lower() in tech_keywords for skill in skills):
        job_titles.append({
            "title": "Software Engineer",
            "company": "Tech Company",
            "location": "Remote / Hybrid",
            "description": "Development role focused on building scalable applications and systems.",
            "match_score": 85,
            "required_skills": skills[:3] if skills else ["Programming", "Problem Solving"]
        })
        job_titles.append({
            "title": "Full Stack Developer",
            "company": "Startup or Mid-size Company",
            "location": "Various Locations",
            "description": "Full lifecycle development with both frontend and backend responsibilities.",
            "match_score": 80,
            "required_skills": skills[:3] if skills else ["Web Development", "Database"]
        })
    
    if any(skill.lower() in business_keywords for skill in skills) or len([s for s in tech_keywords if s in ' '.join(skills).lower()]) < 2:
        job_titles.append({
            "title": "Business Analyst",
            "company": "Corporate / Consulting",
            "location": "Office / Hybrid",
            "description": "Analyze business needs and translate them into technical solutions.",
            "match_score": 75,
            "required_skills": ["Analytical", "Communication", "Business Process"]
        })
    
   
    if len(job_titles) < 3:
        job_titles.append({
            "title": "Project Manager",
            "company": "Various Industries",
            "location": "Remote / Office",
            "description": "Lead and coordinate projects across teams and stakeholders.",
            "match_score": 70,
            "required_skills": ["Leadership", "Organization", "Communication"]
        })
        job_titles.append({
            "title": "Operations Analyst",
            "company": "Various Companies",
            "location": "Hybrid",
            "description": "Optimize business processes and operations efficiency.",
            "match_score": 72,
            "required_skills": ["Analysis", "Process Improvement", "Data"]
        })
    
    return job_titles[:5]

