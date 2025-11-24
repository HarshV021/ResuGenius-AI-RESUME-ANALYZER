import os
import tempfile
import json
import traceback
from flask import Flask, request, jsonify
from flask_cors import CORS
import sys
from dotenv import load_dotenv

load_dotenv()

# Verify environment variables loaded
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GEN_MODEL_NAME = os.getenv("GEN_MODEL_NAME", "gemini-2.5-flash")
print(f"[OK] Environment loaded - Model: {GEN_MODEL_NAME}")
print(f"[OK] API Key: {'SET (' + str(len(GOOGLE_API_KEY)) + ' chars)' if GOOGLE_API_KEY else 'NOT SET'}")

app = Flask(__name__)
CORS(app)

app.config['LOAD_DOTENV'] = False

# Import the modules
try:
    from analyzer import parse_resume, extract_text_from_pdf, extract_text_from_docx
    from enhancer import rewrite_bullets, generate_cover_letter
    from ats_simulator import ats_score
    from job_matcher import compute_job_match
    try:
        from ai_analyzer import search_jobs_with_ai
    except ImportError:
        def search_jobs_with_ai(*a, **kw):
            return []
    IMPORT_ERROR = None
except Exception as e:
    IMPORT_ERROR = str(e)
    print(f"Import error: {e}")
    
    def parse_resume(*a, **kw): 
        return {"error": "Import error", "details": str(IMPORT_ERROR)}
    def extract_text_from_pdf(*a, **kw): 
        return "PDF text extraction failed"
    def extract_text_from_docx(*a, **kw): 
        return "DOCX text extraction failed"
    def rewrite_bullets(*a, **kw): 
        return ["Rewrite failed due to import error"]
    def generate_cover_letter(*a, **kw): 
        return "Cover letter generation failed due to import error"
    def ats_score(*a, **kw): 
        return 0.0
    def compute_job_match(*a, **kw): 
        return 0.0, []
    def search_jobs_with_ai(*a, **kw):
        return []

@app.route("/")
def home():
    return jsonify({
        "status": "ok", 
        "imports_ok": IMPORT_ERROR is None, 
        "import_error": IMPORT_ERROR
    })

@app.route("/parse", methods=["POST"])
def parse_api():
    tmp_path = None
    try:
        print("\n=== PARSE REQUEST RECEIVED ===")
        if 'file' not in request.files:
            print("ERROR: No file in request")
            return jsonify({"error": "No file uploaded"}), 400
        
        file = request.files['file']
        original_filename = file.filename or "resume"
        print(f"File received: {original_filename}")
        
        if original_filename == '':
            print("ERROR: Empty filename")
            return jsonify({"error": "No file selected"}), 400
        
        
        suffix = os.path.splitext(original_filename)[1].lower()
        
        
        if not suffix:
            content_type = file.content_type or ""
            print(f"No extension found, content-type: {content_type}")
            if 'pdf' in content_type:
                suffix = '.pdf'
            elif 'word' in content_type or 'document' in content_type:
                suffix = '.docx'
            else:
                
                suffix = '.pdf'
                print(f"Unknown type, defaulting to PDF")
        
        print(f"File extension: {suffix}")
        
        # Create temp file
        fd, tmp_path = tempfile.mkstemp(suffix=suffix)
        os.close(fd)  
        
        print(f"Saving to temp file: {tmp_path}")
        file.save(tmp_path)
        print("File saved successfully")
        
        # Process the file
        if suffix == ".pdf":
            print("Extracting text from PDF...")
            raw = extract_text_from_pdf(tmp_path)
            print(f"Extracted {len(raw)} characters")
        elif suffix == ".docx" or suffix == ".doc":
            print("Extracting text from DOCX...")
            raw = extract_text_from_docx(tmp_path)
            print(f"Extracted {len(raw)} characters")
        else:
            print(f"ERROR: Unsupported file type: {suffix}")
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            return jsonify({"error": f"Unsupported file type: {suffix}. Please upload PDF or DOCX."}), 400
        
        print("Parsing resume...")
        parsed = parse_resume(tmp_path, raw_text=raw)
        print("Parse successful!")
        
        # Clean up immediately after parsing
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
                print("Temp file cleaned up")
            except Exception as cleanup_error:
                print(f"Warning: Could not delete temp file: {cleanup_error}")
        
        return jsonify(parsed)
                    
    except Exception as e:
        print(f"\n!!! FATAL ERROR !!!")
        print(f"Error: {str(e)}")
        print(f"Full traceback:\n{traceback.format_exc()}")
        
        
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
                print("Temp file cleaned up after error")
            except Exception as cleanup_error:
                print(f"Warning: Could not delete temp file: {cleanup_error}")
        
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/rewrite", methods=["POST"])
def rewrite_api():
    try:
        # Accept both JSON and form data
        if request.is_json:
            bullets = request.get_json().get('bullets', [])
        else:
            bullets_json = request.form.get('bullets_json', '[]')
            bullets = json.loads(bullets_json)
        
        result = rewrite_bullets(bullets)
        return jsonify({"result": result})
    except Exception as e:
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/cover", methods=["POST"])
def cover_api():
    try:
       
        if request.is_json:
            data = request.get_json()
            parsed = data.get('parsed', {})
            jd_text = data.get('jd_text', '')
        else:
            parsed_json = request.form.get('parsed_json', '{}')
            parsed = json.loads(parsed_json)
            jd_text = request.form.get('jd_text', '')
        
        cover = generate_cover_letter(parsed, jd_text)
        return jsonify({"cover": cover})
    except Exception as e:
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/match", methods=["POST"])
def match_api():
    print("\n=== JOB MATCH REQUEST RECEIVED ===")
    try:
      
        if request.is_json:
            data = request.get_json()
            parsed = data.get('parsed', {})
            jd_text = data.get('jd_text', '')
        else:
            parsed_json = request.form.get('parsed_json', '{}')
            parsed = json.loads(parsed_json)
            jd_text = request.form.get('jd_text', '')
        
        print(f"Job description length: {len(jd_text)} characters")
        print("Starting job match with 18 second timeout...")
        
        
        from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
        
        def run_match():
            try:
                from ai_analyzer import analyze_job_match_with_ai
                return analyze_job_match_with_ai(parsed, jd_text)
            except Exception as ai_error:
                print(f"AI job match failed, using basic: {ai_error}")
                score, missing = compute_job_match(parsed, jd_text)
                skills = parsed.get("skills", [])
                return {
                    "match_score": int(score * 100),
                    "matching_skills": skills[:5] if skills else [],
                    "missing_skills": missing[:5],
                    "recommendations": [
                        "Tailor your resume to include keywords from job description",
                        "Quantify your achievements with numbers and metrics"
                    ],
                    "strengths": ["Good skill set", "Relevant experience"]
                }
        
      
        print("Creating thread pool executor...")
        with ThreadPoolExecutor(max_workers=1) as executor:
            print("Submitting match job...")
            future = executor.submit(run_match)
            try:
                print("Waiting for result (18s timeout)...")
                result = future.result(timeout=18)
                print("Match completed successfully!")
                return jsonify(result)
            except FuturesTimeoutError:
                print("⚠️ Job match TIMED OUT after 18 seconds")
                # Return basic fallback
                skills = parsed.get("skills", [])
                return jsonify({
                    "match_score": 50,
                    "matching_skills": skills[:3] if skills else [],
                    "missing_skills": [],
                    "recommendations": [
                        "Job matching took too long. The analysis may be complex.",
                        "Try with a shorter job description for faster results."
                    ],
                    "strengths": ["Analysis incomplete due to timeout"]
                })
                
    except Exception as e:
        print(f"Match API error: {str(e)}")
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/ats", methods=["POST"])
def ats_api():
    try:
        
        if request.is_json:
            parsed = request.get_json().get('parsed', {})
        else:
            parsed_json = request.form.get('parsed_json', '{}')
            parsed = json.loads(parsed_json)
        
        
        try:
            from ai_analyzer import analyze_ats_with_ai
            analysis = analyze_ats_with_ai(parsed)
            return jsonify(analysis)
        except Exception as ai_error:
            print(f"AI analysis failed, using basic: {ai_error}")
            score = ats_score(parsed)
            return jsonify({"score": score, "overall_score": score})
    except Exception as e:
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/improvements", methods=["POST"])
def improvements_api():
    try:
        # Accept both JSON and form data
        if request.is_json:
            parsed = request.get_json().get('parsed', {})
        else:
            parsed_json = request.form.get('parsed_json', '{}')
            parsed = json.loads(parsed_json)
        
        from ai_analyzer import get_improvement_suggestions
        suggestions = get_improvement_suggestions(parsed)
        return jsonify(suggestions)
    except Exception as e:
        return jsonify({
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

@app.route("/search-jobs", methods=["POST"])
def search_jobs_api():
    print("\n=== JOB SEARCH REQUEST RECEIVED ===")
    try:
        
        if request.is_json:
            data = request.get_json()
            parsed = data.get('parsed', {})
        else:
            parsed_json = request.form.get('parsed_json', '{}')
            parsed = json.loads(parsed_json)
        
        print(f"Parsed resume for job search. Skills: {parsed.get('skills', [])}")
        
        
        from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
        
        def run_search():
            try:
                from ai_analyzer import search_jobs_with_ai
                return search_jobs_with_ai(parsed)
            except Exception as search_error:
                print(f"Job search failed: {search_error}")
                return []
        
        
        print("Creating thread pool executor for job search...")
        with ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(run_search)
            try:
                jobs = future.result(timeout=20)
                print(f"Job search completed. Found {len(jobs)} jobs.")
                return jsonify({"jobs": jobs})
            except FuturesTimeoutError:
                print("Job search timeout after 20 seconds")
                return jsonify({
                    "jobs": [],
                    "timeout": True,
                    "message": "Job search took too long. Please try again."
                }), 200
        
    except Exception as e:
        print(f"Job search error: {e}")
        print(traceback.format_exc())
        return jsonify({
            "jobs": [],
            "error": str(e), 
            "traceback": traceback.format_exc()
        }), 500

if __name__ == "__main__":
    print("Starting Flask app...")
    app.run(host="0.0.0.0", port=8001, debug=True)
