"""
run.py — Master entry point for the Weather Prediction system.
Steps:
  1. Generate synthetic weather dataset  (data/generate_data.py)
  2. Train ML models & save artifacts    (src/train_model.py)
  3. Launch Flask web app                (app/app.py)
"""

import os
import sys
import subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))

def banner(msg):
    print("\n" + "=" * 60)
    print(f"  {msg}")
    print("=" * 60)

def run_step(label, script_path):
    banner(label)
    result = subprocess.run([sys.executable, script_path], cwd=ROOT)
    if result.returncode != 0:
        print(f"\n[ERROR] Step failed: {label}")
        sys.exit(result.returncode)

if __name__ == '__main__':
    # Step 1 — Generate data
    run_step("STEP 1 / 3 — Fetching Real Historical Weather Data",
             os.path.join(ROOT, 'data', 'fetch_real_data.py'))

    # Step 2 — Train models
    run_step("STEP 2 / 3 — Training ML Models",
             os.path.join(ROOT, 'src', 'train_model.py'))

    # Step 3 — Launch app
    banner("STEP 3 / 3 — Launching Weather AI Services")
    print("-> Starting Flask Backend (Port 5000)...")
    app_script = os.path.join(ROOT, 'app', 'app.py')
    os.environ['FLASK_ENV'] = 'development'
    flask_process = subprocess.Popen([sys.executable, app_script], cwd=ROOT)
    
    print("-> Starting React Frontend (Vite)...")
    frontend_dir = os.path.join(ROOT, 'frontend')
    try:
        # Use npm script to run Vite
        vite_process = subprocess.Popen(['npm', 'run', 'dev'], cwd=frontend_dir, shell=True)
        print("\n=== Services Running ===")
        print("Backend: http://127.0.0.1:5000")
        print("Frontend: Check Vite output for URL (usually http://localhost:5173)")
        print("\nPress Ctrl+C to terminate both servers.")
        
        flask_process.wait()
        vite_process.wait()
    except KeyboardInterrupt:
        print("\nTerminating services...")
        flask_process.terminate()
        vite_process.terminate()
        sys.exit(0)
