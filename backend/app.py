from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
from datetime import datetime
from dotenv import load_dotenv
from core.db import db
from core.face_recognition import register_face, verify_face
from core.anti_spoofing import check_liveliness

load_dotenv()

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "Smart Attendance API is running"})

@app.route('/api/register', methods=['POST'])
def register_student():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
        
    student_id = data.get('student_id')
    name = data.get('name')
    image_base64 = data.get('image')
    
    if not student_id or not name or not image_base64:
        return jsonify({"error": "student_id, name, and image are required"}), 400
        
    # 1. Run Liveness check (Anti-Spoofing)
    if not check_liveliness(image_base64):
        return jsonify({"error": "Spoofing detected! Live face required."}), 403
        
    # 2. Verify face and extract encoding
    encoding = register_face(image_base64)
    if encoding is None:
        return jsonify({"error": "No face detected or multiple faces found"}), 400
        
    # 2. Store in DB
    try:
        # Check if student already exists
        existing = db.execute_read("SELECT student_id FROM students WHERE student_id = %s", (student_id,))
        if existing:
            return jsonify({"error": f"Student with ID {student_id} is already registered."}), 400
            
        success = db.execute_write(
            "INSERT INTO students (student_id, name, face_encoding) VALUES (%s, %s, %s)",
            (student_id, name, json.dumps(encoding))
        )
        if not success:
            return jsonify({"error": "Database write error. Could not register student."}), 500
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500
        
    return jsonify({"message": f"Student {name} registered successfully!"})

@app.route('/api/mark_attendance', methods=['POST'])
def mark_attendance():
    data = request.json
    if not data or not data.get('image'):
        return jsonify({"error": "Image is required"}), 400
        
    image_base64 = data.get('image')
    
    # 1. Anti-Spoofing Check
    if not check_liveliness(image_base64):
        return jsonify({"error": "Spoofing detected! Live face required."}), 403
        
    # 2. Recognize Face
    student_id = verify_face(image_base64)
    if not student_id:
        return jsonify({"error": "Face not recognized in database"}), 404
        
    # 3. Log Attendance in DB
    try:
        student = db.execute_read("SELECT name FROM students WHERE student_id = %s", (student_id,))
        if not student:
            return jsonify({"error": f"Recognized student {student_id} not found in database."}), 500
        student_name = student[0][0]

        success = db.execute_write(
            "INSERT INTO attendance (student_id) VALUES (%s)",
            (student_id,)
        )
        if not success:
            return jsonify({"error": "Database error: Could not log attendance"}), 500
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500
        
    return jsonify({"message": f"Attendance marked for {student_name} ({student_id})"})

@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        # Get total students
        total_students_res = db.execute_read("SELECT COUNT(*) FROM students")
        total_students = total_students_res[0][0] if total_students_res else 0
        
        # Get present today
        if db.db_type == 'sqlite':
            present_today_res = db.execute_read(
                "SELECT COUNT(DISTINCT student_id) FROM attendance WHERE date(timestamp) = date('now', 'localtime')"
            )
        else:
            present_today_res = db.execute_read(
                "SELECT COUNT(DISTINCT student_id) FROM attendance WHERE DATE(timestamp) = CURDATE()"
            )
        present_today = present_today_res[0][0] if present_today_res else 0
        
        absent_today = max(0, total_students - present_today)
        attendance_rate = round((present_today / total_students * 100), 1) if total_students > 0 else 0.0
        
        # Fetch recent logs (last 10 logs)
        if db.db_type == 'sqlite':
            query = """
                SELECT a.student_id, s.name, datetime(a.timestamp, 'localtime') 
                FROM attendance a 
                JOIN students s ON a.student_id = s.student_id 
                ORDER BY a.timestamp DESC 
                LIMIT 10
            """
        else:
            query = """
                SELECT a.student_id, s.name, a.timestamp 
                FROM attendance a 
                JOIN students s ON a.student_id = s.student_id 
                ORDER BY a.timestamp DESC 
                LIMIT 10
            """
        logs_res = db.execute_read(query)
        recent_logs = []
        for row in logs_res:
            dt = None
            raw_ts = row[2]
            if isinstance(raw_ts, str):
                try:
                    raw_ts = raw_ts.split('.')[0]
                    dt = datetime.strptime(raw_ts, "%Y-%m-%d %H:%M:%S")
                except Exception:
                    pass
            elif isinstance(raw_ts, datetime):
                dt = raw_ts
            
            time_str = dt.strftime("%I:%M %p") if dt else str(raw_ts)
            
            recent_logs.append({
                "student_id": row[0],
                "name": row[1],
                "time": time_str,
                "status": "Present"
            })
            
        return jsonify({
            "total_students": total_students,
            "present_today": present_today,
            "absent_today": absent_today,
            "attendance_rate": f"{attendance_rate}%",
            "recent_logs": recent_logs
        })
    except Exception as e:
        return jsonify({"error": f"Error loading stats: {e}"}), 500

@app.route('/api/students', methods=['GET'])
def get_students():
    try:
        rows = db.execute_read("SELECT student_id, name, created_at FROM students ORDER BY name ASC")
        students = []
        for row in rows:
            students.append({
                "student_id": row[0],
                "name": row[1],
                "created_at": str(row[2])
            })
        return jsonify(students)
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500

@app.route('/api/students/<old_id>', methods=['PUT'])
def update_student(old_id):
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
        
    new_id = data.get('student_id')
    new_name = data.get('name')
    
    if not new_id or not new_name:
        return jsonify({"error": "student_id and name are required"}), 400
        
    try:
        existing = db.execute_read("SELECT name FROM students WHERE student_id = %s", (old_id,))
        if not existing:
            return jsonify({"error": f"Student with ID {old_id} not found"}), 404
            
        if new_id != old_id:
            taken = db.execute_read("SELECT name FROM students WHERE student_id = %s", (new_id,))
            if taken:
                return jsonify({"error": f"Student ID {new_id} is already taken"}), 400
                
            db.execute_write("UPDATE attendance SET student_id = %s WHERE student_id = %s", (new_id, old_id))
            db.execute_write("UPDATE students SET student_id = %s, name = %s WHERE student_id = %s", (new_id, new_name, old_id))
        else:
            db.execute_write("UPDATE students SET name = %s WHERE student_id = %s", (new_name, old_id))
            
        return jsonify({"message": "Student profile updated successfully!"})
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500

@app.route('/api/students/<student_id>', methods=['DELETE'])
def delete_student(student_id):
    try:
        existing = db.execute_read("SELECT name FROM students WHERE student_id = %s", (student_id,))
        if not existing:
            return jsonify({"error": f"Student with ID {student_id} not found"}), 404
            
        db.execute_write("DELETE FROM attendance WHERE student_id = %s", (student_id,))
        db.execute_write("DELETE FROM students WHERE student_id = %s", (student_id,))
        
        return jsonify({"message": f"Student with ID {student_id} deleted successfully!"})
    except Exception as e:
        return jsonify({"error": f"Database error: {e}"}), 500

if __name__ == '__main__':
    app.run(port=int(os.getenv('PORT', 5000)), debug=False, threaded=False)

