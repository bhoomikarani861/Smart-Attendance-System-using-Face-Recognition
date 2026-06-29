import os
import sqlite3
import mysql.connector
import json

class Database:
    def __init__(self):
        self.db_type = None  # 'mysql' or 'sqlite'
        self.conn = None
        self.connect()

    def connect(self):
        # Try MySQL connection if configured
        try:
            host = os.getenv('DB_HOST', 'localhost')
            user = os.getenv('DB_USER', 'root')
            password = os.getenv('DB_PASSWORD', '')
            database = os.getenv('DB_NAME', 'smart_attendance')
            
            # Simple connection check with short timeout
            self.conn = mysql.connector.connect(
                host=host,
                user=user,
                password=password,
                database=database,
                connect_timeout=2
            )
            self.db_type = 'mysql'
            print("Successfully connected to MySQL Database.")
        except Exception as e:
            print(f"MySQL connection failed: {e}. Falling back to SQLite.")
            self.db_type = 'sqlite'
            # SQLite path is local to the backend folder
            db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'smart_attendance.db')
            self.conn = sqlite3.connect(db_path, check_same_thread=False)
            self.init_sqlite_db()
            print(f"Successfully initialized SQLite Database at: {db_path}")

    def init_sqlite_db(self):
        try:
            cursor = self.conn.cursor()
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS students (
                student_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                face_encoding TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """)
            cursor.execute("""
            CREATE TABLE IF NOT EXISTS attendance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id TEXT NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(student_id) REFERENCES students(student_id)
            )
            """)
            self.conn.commit()
        except Exception as e:
            print(f"Error initializing SQLite tables: {e}")

    def execute_write(self, query, params=None):
        """Executes INSERT/UPDATE/DELETE queries and commits."""
        if params is None:
            params = ()
        
        # Translate placeholder %s to ? if SQLite
        active_query = query
        if self.db_type == 'sqlite':
            active_query = query.replace('%s', '?')

        try:
            cursor = self.conn.cursor()
            cursor.execute(active_query, params)
            self.conn.commit()
            return True
        except Exception as e:
            print(f"Database write error: {e}")
            # Try to reconnect and retry once
            try:
                self.connect()
                active_query = query
                if self.db_type == 'sqlite':
                    active_query = query.replace('%s', '?')
                cursor = self.conn.cursor()
                cursor.execute(active_query, params)
                self.conn.commit()
                return True
            except Exception as retry_e:
                print(f"Database retry write failed: {retry_e}")
                return False

    def execute_read(self, query, params=None):
        """Executes SELECT queries and returns all results."""
        if params is None:
            params = ()

        # Translate placeholder %s to ? if SQLite
        active_query = query
        if self.db_type == 'sqlite':
            active_query = query.replace('%s', '?')

        try:
            cursor = self.conn.cursor()
            cursor.execute(active_query, params)
            return cursor.fetchall()
        except Exception as e:
            print(f"Database read error: {e}")
            try:
                self.connect()
                active_query = query
                if self.db_type == 'sqlite':
                    active_query = query.replace('%s', '?')
                cursor = self.conn.cursor()
                cursor.execute(active_query, params)
                return cursor.fetchall()
            except Exception as retry_e:
                print(f"Database retry read failed: {retry_e}")
                return []

# Create a database instance
db = Database()
