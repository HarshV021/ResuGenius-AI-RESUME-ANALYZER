# ats_simulator.py
def ats_score(parsed: dict) -> float:
   
    score = 0.0
    text = parsed.get("text","") or ""
    if parsed.get("email"):
        score += 12
    if parsed.get("phone"):
        score += 12
    skills = parsed.get("skills") or []
    score += min(30, 6 * len(skills))
    if parsed.get("experience"):
        score += 20
    if parsed.get("education"):
        score += 12
    # penalize extremely short resumes
    if len(text.split()) < 200:
        score -= 10
    return max(0.0, min(100.0, float(score)))
