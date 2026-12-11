import os
from flask import Flask, jsonify, request
from flask_cors import CORS
import database as db

def create_app(db_path=None):
    app = Flask(__name__)
    app.config['MAX_CONTENT_LENGTH'] = 4096
    path = db_path or os.environ.get('IOT_DB_PATH') or db.DB_PATH
    CORS(app, resources={r'/api/*': {'origins': '*'}})
    db.init_db(path)

    def error(message, code=400):
        return jsonify(status='error', message=message), code

    @app.get('/')
    def index():
        return jsonify(project='IoT Room Monitoring', status='success', message='Backend Flask berjalan')

    @app.post('/api/telemetry')
    def telemetry():
        if not request.is_json:
            return error('Content-Type harus application/json', 415)
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return error('JSON harus berupa objek yang valid')
        for key, low, high in [('temperature', -40, 80), ('humidity', 0, 100)]:
            value = data.get(key)
            if type(value) not in (int, float) or not low <= value <= high:
                return error(f'{key} harus angka antara {low} dan {high}')
        if data.get('fan_status') not in ('ON', 'OFF'):
            return error('fan_status harus ON atau OFF')
        row = db.insert_data(data['temperature'], data['humidity'], data['fan_status'], path)
        return jsonify(status='success', data=row), 201

    @app.get('/api/latest')
    def latest():
        rows = db.history(1,path)
        return jsonify(status='success', data=rows[0] if rows else None)

    @app.get('/api/history')
    def history():
        try:
            limit = int(request.args.get('limit', 100))
        except ValueError:
            return error('limit harus bilangan bulat')
        if not 1 <= limit <= 1000:
            return error('limit harus antara 1 dan 1000')
        return jsonify(status='success', data=db.history(limit,path))

    @app.get('/api/statistics')
    def statistics():
        return jsonify(status='success', data=db.statistics(path))

    @app.errorhandler(413)
    def too_large(_):
        return error('Payload terlalu besar',413)
    return app

if __name__ == '__main__':
    create_app().run(host='127.0.0.1', port=5000, debug=False)
