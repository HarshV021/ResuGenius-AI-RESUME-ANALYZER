import os, traceback, re
from typing import List
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
GEN_MODEL_NAME = os.getenv("GEN_MODEL_NAME", "gemini-1.5-pro")

def rewrite_bullets(bullets: List[str]) -> List[str]:
    if not bullets:
        return []
    
    
    if GOOGLE_API_KEY:
        try:
            text = _rewrite_with_gemini_auto(bullets)
            parsed = parse_model_list_response(text, len(bullets))
            if parsed:
                return parsed
        except Exception as e:
            print(f"Gemini rewrite failed, using heuristic: {e}")
    
    elif OPENAI_API_KEY:
        try:
            text = _rewrite_with_openai(bullets)
            parsed = parse_model_list_response(text, len(bullets))
            if parsed:
                return parsed
        except Exception as e:
            print(f"OpenAI rewrite failed, using heuristic: {e}")
    
    
    return heuristic_rewrite(bullets)


def generate_cover_letter(parsed_resume: dict, job_description: str) -> str:
    name = parsed_resume.get("name") or "Candidate"
    skills = ", ".join(parsed_resume.get("skills", [])[:8]) or "relevant skills"

   
    if GOOGLE_API_KEY:
        try:
            return _generate_cover_with_gemini_auto(name, skills, job_description)
        except Exception as e:
            print(f"Gemini cover letter failed, using template: {e}")
    
    elif OPENAI_API_KEY:
        try:
            return _generate_cover_with_openai(name, skills, job_description)
        except Exception as e:
            print(f"OpenAI cover letter failed, using template: {e}")

    # Fallback to simple template-based cover letter
    return (f"Dear Hiring Manager,\n\n"
            f"I am writing to express my interest in the role described as: {job_description[:400]}...\n\n"
            f"I bring experience in {skills} and a proven track record of delivering results. "
            f"I would welcome the opportunity to discuss how my background fits your needs.\n\nSincerely,\n{name}")



def _normalize_list(out_list, n):
    cleaned = [s.strip() for s in out_list if s and s.strip()]
    if len(cleaned) >= n:
        return cleaned[:n]
    while len(cleaned) < n:
        cleaned.append("No rewrite available for this bullet.")
    return cleaned

def parse_model_list_response(response_text: str, n: int) -> List[str]:
   
    if not response_text:
        return []

    
    text = response_text.strip()
 
    first_line = text.splitlines()[0].strip()
    if re.match(r'(?i)^(here (are|is)|the rewritten|below are|generated|output:)', first_line):
        
        text = "\n".join(text.splitlines()[1:]).strip()

    lines = text.splitlines()

 
    numbered = []
    for ln in lines:
        m = re.match(r'^\s*\d+[\.\)\-:]\s*(.+)$', ln)
        if m:
            numbered.append(m.group(1).strip())
    if numbered:
        return _normalize_list(numbered, n)

   
    bullets = []
    for ln in lines:
        if re.match(r'^\s*[-\u2022\u2023\u2013\u2014]\s*(.+)$', ln):
            bullets.append(re.sub(r'^\s*[-\u2022\u2023\u2013\u2014]\s*', '', ln).strip())
    if bullets:
        return _normalize_list(bullets, n)

   
    paras = [p.strip() for p in re.split(r'\n\s*\n', text) if p.strip()]
    if len(paras) >= 1:
        
        if len(paras) >= n:
            return _normalize_list(paras, n)
        
        inside = []
        for p in paras:
            for sub in p.splitlines():
                s = sub.strip()
                if s:
                    inside.append(s)
        if inside:
            return _normalize_list(inside, n)

   
    sents = re.split(r'(?<=[\.\?\!])\s+', text)
    sents = [s.strip() for s in sents if len(s.strip()) > 10] 
    if sents:
        return _normalize_list(sents, n)

   
    return []

# ---------------- Gemini (Google) ----------------
def _get_candidate_model():
    
    if GEN_MODEL_NAME:
        return GEN_MODEL_NAME
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=GOOGLE_API_KEY)
        gen = None
        try:
            gen = genai.list_models()
        except Exception:
            try:
                gen = genai.get_models()
            except Exception:
                gen = None
        models = []
        if gen is not None:
            try:
                for m in gen:
                    models.append(m)
            except TypeError:
                models.append(gen)
        # choose first sensible name
        for m in models:
            try:
                name = (m.get("name") if isinstance(m, dict) else getattr(m, "name", None)) or str(m)
                if name and any(k in name.lower() for k in ("gemini", "bison", "text")):
                    return name
            except Exception:
                continue
    except Exception:
        pass
    return "gemini-1.5-flash"

def _rewrite_with_gemini_auto(bullets: List[str]) -> str:
    import google.generativeai as genai
    genai.configure(api_key=GOOGLE_API_KEY)
    model_name = _get_candidate_model()
    model = genai.GenerativeModel(model_name)
    prompt = ("Rewrite each of these resume bullet points in STAR (Situation, Task, Action, Result) format. "
              "Keep concise, factual, and do NOT invent numbers. Return as a numbered list or separate lines:\n\n")
    for b in bullets:
        prompt += f"- {b}\n"
  
    resp = model.generate_content(prompt)
    text = resp.text if hasattr(resp, "text") else str(resp)
    # return raw text to parser
    return text

def _generate_cover_with_gemini_auto(name, skills, job_description):
    import google.generativeai as genai
    genai.configure(api_key=GOOGLE_API_KEY)
    model_name = _get_candidate_model()
    model = genai.GenerativeModel(model_name)
    prompt = (f"Write a concise (180–260 words) professional cover letter for {name} applying to:\n"
              f"{job_description[:800]}\n\nHighlight these skills: {skills}. Do not invent facts.")
    resp = model.generate_content(prompt)
    return resp.text if hasattr(resp, "text") else str(resp)


# ---------------- OpenAI fallback ----------------
def _rewrite_with_openai(bullets: List[str]) -> str:
    import openai
    openai.api_key = OPENAI_API_KEY
    prompt = "Rewrite these resume bullets into concise STAR-style accomplishments. Do not fabricate numbers.\n\n"
    for b in bullets:
        prompt += f"- {b}\n"
    resp = openai.ChatCompletion.create(model="gpt-3.5-turbo", messages=[{"role":"user","content":prompt}], temperature=0.2, max_tokens=600)
    text = resp['choices'][0]['message']['content']
    return text

def _generate_cover_with_openai(name, skills, job_description):
    import openai
    openai.api_key = OPENAI_API_KEY
    prompt = (f"Write a concise professional cover letter for {name} applying to: {job_description[:800]}\n"
              f"Highlight these skills: {skills}. Do not invent facts.")
    resp = openai.ChatCompletion.create(model="gpt-3.5-turbo", messages=[{"role":"user","content":prompt}], temperature=0.2, max_tokens=600)
    return resp['choices'][0]['message']['content']


# ---------------- Local heuristic fallback ----------------
def heuristic_rewrite(bullets: List[str]) -> List[str]:
    out = []
    verbs = ["Improved", "Developed", "Implemented", "Designed", "Led", "Optimized", "Reduced", "Increased"]
    for b in bullets:
        s = b.strip()
        if not s:
            out.append("No content to rewrite.")
            continue
        if len(s) > 140:
            s = s[:137] + "..."
        if not any(s.lower().startswith(v.lower()) for v in verbs):
            s = verbs[0] + " " + s[0].lower() + s[1:]
        out.append(s)
    return out

def strip_number_prefix(s):
    return re.sub(r'^\s*\d+[\.\)\-:]*\s*', '', s).strip()
