from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from flask_cors import CORS
from datetime import datetime

app = Flask(__name__)
CORS(app)

# --------------------
# Existing Database Connection
# --------------------
app.config['SQLALCHEMY_DATABASE_URI'] = (
    'mysql+pymysql://root:Health#123@devopenatlas.humanbrain.in:3306/OPEN_ATLAS'
)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --------------------
# Model (Existing Table)
# --------------------
class GroupProject(db.Model):
    __tablename__ = 'groups_project'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), unique=True, nullable=False)
    description = db.Column(db.Text)
    project_type = db.Column(db.String(100))
    group_id = db.Column(db.Integer)
    creator_id = db.Column(db.Integer)
    ontology = db.Column(db.String(255))
    created_at = db.Column(db.DateTime)
    updated_at = db.Column(db.DateTime)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "project_type": self.project_type,
            "group_id": self.group_id,
            "creator_id": self.creator_id,
            "ontology": self.ontology,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }
    
# --------------------
# 1. GET /projects
# --------------------
@app.route('/projects', methods=['GET'])
def get_projects():
    try:
        projects = GroupProject.query.all()
        return jsonify([p.to_dict() for p in projects]), 200
    except SQLAlchemyError as e:
        return jsonify({"error": str(e)}), 500


# --------------------
# 2. POST /projects
# --------------------
@app.route('/projects', methods=['POST'])
def create_project():
    data = request.json

    if not data or not data.get('name'):
        return jsonify({"error": "Project name is required"}), 400

    project = GroupProject(
        name=data['name'],
        description=data.get('description'),
        project_type=data.get('project_type'),
        group_id=data.get('group_id'),
        creator_id=data.get('creator_id'),
        ontology=data.get('ontology'),
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )

    try:
        db.session.add(project)
        db.session.commit()

        return jsonify({
            "message": "Project created successfully",
            "id": project.id
        }), 201

    except IntegrityError as e:
        db.session.rollback()

        error_message = str(e.orig)

        # Duplicate project name
        if "UNIQUE constraint" in error_message or "duplicate" in error_message.lower():
            return jsonify({
                "error": "Duplicate project name",
                "details": error_message
            }), 400

        # Foreign key constraint error
        if "FOREIGN KEY constraint" in error_message:
            return jsonify({
                "error": "Foreign key constraint error",
                "details": error_message
            }), 400

        return jsonify({
            "error": "Integrity error",
            "details": error_message
        }), 400

    except SQLAlchemyError as e:
        db.session.rollback()
        return jsonify({
            "error": "Database error",
            "details": str(e)
        }), 500

# --------------------
# 3. DELETE /projects/<id>
# --------------------
@app.route('/projects/<int:project_id>', methods=['DELETE'])
def delete_project(project_id):
    try:
        project = GroupProject.query.get(project_id)

        if not project:
            return jsonify({"error": "Project not found"}), 404

        db.session.delete(project)
        db.session.commit()

        return jsonify({"message": "Project deleted successfully"}), 200

    except IntegrityError as e:
        db.session.rollback()
        return jsonify({
            "error": "Cannot delete project due to constraint",
            "details": str(e.orig)
        }), 400

    except SQLAlchemyError as e:
        db.session.rollback()
        return jsonify({
            "error": "Database error",
            "details": str(e)
        }), 500


# --------------------
# Run App
# --------------------
if __name__ == '__main__':
    app.run(debug=True)
