from deepface import DeepFace
from .face_recognition import base64_to_image

def check_liveliness(base64_image):
    """
    Checks if the face is a live person or a photo/video spoof.
    Uses DeepFace FASNet anti-spoofing functionality.
    """
    try:
        img = base64_to_image(base64_image)
        res = DeepFace.extract_faces(img_path=img, anti_spoofing=True, enforce_detection=False)
        if not res:
            print("Anti-spoofing: No face found in image.")
            return False
            
        is_real = res[0].get('is_real', False)
        score = res[0].get('antispoof_score', 0.0)
        print(f"Anti-spoofing: is_real={is_real}, score={score:.4f}")
        return is_real
    except Exception as e:
        print(f"Anti-spoofing error: {e}")
        return False
