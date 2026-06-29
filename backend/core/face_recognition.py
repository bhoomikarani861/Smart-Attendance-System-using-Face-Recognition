from deepface import DeepFace
import cv2
import numpy as np
import base64

def base64_to_image(base64_string):
    if ',' in base64_string:
        base64_string = base64_string.split(',')[1]
    img_data = base64.b64decode(base64_string)
    np_arr = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    return img

def register_face(base64_image):
    """Detects face and returns mathematical encoding using DeepFace"""
    img = base64_to_image(base64_image)
    try:
        # Get face embeddings using DeepFace (using Facenet for speed & size)
        objs = DeepFace.represent(img_path=img, model_name="Facenet", enforce_detection=True)
        if not objs:
            return None
        return objs[0]["embedding"]
    except Exception as e:
        print(f"Face registration error: {e}")
        return None

import json
from .db import db

def compute_cosine_similarity(a, b):
    a = np.array(a)
    b = np.array(b)
    dot_product = np.dot(a, b)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(dot_product / (norm_a * norm_b))

def verify_face(base64_image):
    """Compares incoming face to DB encodings and returns student_id"""
    img = base64_to_image(base64_image)
    try:
        # Extract embedding for incoming face (using Facenet)
        objs = DeepFace.represent(img_path=img, model_name="Facenet", enforce_detection=True)
        if not objs:
            return None
        incoming_embedding = objs[0]["embedding"]
        
        # Fetch all encodings from Database
        rows = db.execute_read("SELECT student_id, face_encoding FROM students")
        if not rows:
            print("No students registered in database.")
            return None
            
        best_match = None
        highest_similarity = -1.0
        similarity_threshold = 0.65  # Cosine similarity threshold (corresponds to ~0.35 cosine distance)

        for student_id, face_encoding_json in rows:
            try:
                stored_embedding = json.loads(face_encoding_json)
                similarity = compute_cosine_similarity(incoming_embedding, stored_embedding)
                if similarity > highest_similarity:
                    highest_similarity = similarity
                    best_match = student_id
            except Exception as parse_e:
                print(f"Error parsing face encoding for student {student_id}: {parse_e}")
                continue

        print(f"Best match: {best_match} with similarity: {highest_similarity:.4f}")
        if highest_similarity >= similarity_threshold:
            return best_match
            
        return None
    except Exception as e:
        print(f"Face verification error: {e}")
        return None

