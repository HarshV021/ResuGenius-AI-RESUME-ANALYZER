import re
import docx2txt
import pdfplumber

#Name Extraction
def extract_names_simple(text):
    """Simple name extraction without spaCy"""
    lines = text.split('\n')
    for line in lines[:5]:  
        line = line.strip()
        if line and len(line.split()) <= 4:  
            
            if re.match(r'^[A-Za-z\s\.]+$', line) and len(line.split()) >= 2:
                return line
    return None

EMAIL_RE = re.compile(r"[A-Za-z0-9\.\+_-]+@[A-Za-z0-9\._-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"(\+?\d{1,3}[\s-])?(?:\d{10}|\d{5}[\s-]\d{5}|\d{3}[\s-]\d{3}[\s-]\d{4})")

def extract_text_from_pdf(path: str) -> str:
    text = ""
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            t = page.extract_text()
            if t:
                text += t + "\n"
    return text

def extract_text_from_docx(path: str) -> str:
    return docx2txt.process(path)

def basic_skill_extract(text: str):
    SKILL_KEYWORDS = ["python","java","c++","c","c#","javascript","react","node","flask","django","tensorflow",
                      "pytorch","sql","nosql","docker","kubernetes","aws","gcp","azure","html","css","machine learning",
                      "deep learning","nlp","computer vision","pandas","numpy","scikit-learn","fastapi","streamlit"]
    skills = set()
    lower = text.lower()
    for kw in SKILL_KEYWORDS:
        if kw in lower:
            skills.add(kw)
    return sorted(skills)

def find_emails(text: str):
    return EMAIL_RE.findall(text)

def find_phones(text: str):
    phones = PHONE_RE.findall(text)
    
    results = []
    for p in phones:
        
        joined = "".join(p)
        cleaned = re.sub(r'\s+|-', '', joined)
        if cleaned:
            results.append(cleaned)
    return results

def parse_resume(path: str, raw_text: str = None):
    if path.lower().endswith('.pdf'):
        text = raw_text or extract_text_from_pdf(path)
    elif path.lower().endswith('.docx'):
        text = raw_text or extract_text_from_docx(path)
    else:
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            text = f.read()

    parsed = {}
    parsed["text"] = text

    
    name = extract_names_simple(text)
    if not name:
        for line in text.splitlines():
            s = line.strip()
            if s and len(s.split()) <= 5:
                name = s
                break

    parsed["name"] = name
    emails = find_emails(text)
    parsed["email"] = emails[0] if emails else None
    phones = find_phones(text)
    parsed["phone"] = phones[0] if phones else None
    parsed["skills"] = basic_skill_extract(text)
    parsed["education"] = extract_section(text, ["education","academic","qualifications"])
    parsed["experience"] = extract_section(text, ["experience","work experience","professional experience"])
    parsed["projects"] = extract_section(text, ["projects","personal projects","academic projects"])
    parsed["certifications"] = extract_section(text, ["certifications","certificates"])
    parsed["bullets"] = extract_bullets(parsed.get("experience","") + "\n" + parsed.get("projects",""))
    return parsed

def extract_section(text: str, headers):
    lower = text.lower()
    for h in headers:
        if h in lower:
            idx = lower.find(h)
            snippet = text[idx: idx + 2000]
            
            for other in ["education","experience","projects","skills","certifications","achievements","hobbies","summary","objective"]:
                if other != h:
                    oidx = snippet.lower().find(other)
                    if oidx > 40:
                        snippet = snippet[:oidx]
            return snippet.strip()
    return ""

def extract_bullets(section_text: str):
    bullets = []
    for line in section_text.splitlines():
        s = line.strip()
        if not s:
            continue
        if s.startswith("-") or s.startswith("*") or s.startswith("•") or s.startswith("–"):
            bullets.append(s.lstrip("-*•– ").strip())
            continue
        if len(s) > 60 and (s.lower().startswith("developed") or s.lower().startswith("designed") or s.lower().startswith("implemented") or "developed" in s.lower()):
            bullets.append(s)
    return bullets
