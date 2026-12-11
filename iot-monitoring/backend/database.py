import sqlite3
from pathlib import Path
from contextlib import closing
from datetime import datetime, timezone, timedelta

DB_PATH = Path(__file__).with_name('monitoring.db')

def connect(path=DB_PATH):
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(path=DB_PATH):
    with closing(connect(path)) as conn, conn:
        conn.execute('''CREATE TABLE IF NOT EXISTS telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            temperature REAL NOT NULL CHECK(temperature BETWEEN -40 AND 80),
            humidity REAL NOT NULL CHECK(humidity BETWEEN 0 AND 100),
            fan_status TEXT NOT NULL CHECK(fan_status IN ('ON','OFF')),
            timestamp TEXT NOT NULL)''')

def insert_data(temperature, humidity, fan_status, path=DB_PATH):
    timestamp = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec='milliseconds')
    with closing(connect(path)) as conn, conn:
        cur = conn.execute('INSERT INTO telemetry (temperature,humidity,fan_status,timestamp) VALUES (?,?,?,?)', (temperature,humidity,fan_status,timestamp))
        return dict(conn.execute('SELECT * FROM telemetry WHERE id=?',(cur.lastrowid,)).fetchone())

def history(limit=100, path=DB_PATH):
    with closing(connect(path)) as conn:
        return [dict(r) for r in conn.execute('SELECT * FROM telemetry ORDER BY id DESC LIMIT ?', (limit,))]

def statistics(path=DB_PATH):
    with closing(connect(path)) as conn:
        r = conn.execute('''SELECT COUNT(*) AS count, MIN(temperature) AS tmin, MAX(temperature) AS tmax, AVG(temperature) AS tavg, MIN(humidity) AS hmin, MAX(humidity) AS hmax, AVG(humidity) AS havg FROM telemetry''').fetchone()
        return {'count':r['count'], 'temperature':{'min':r['tmin'],'max':r['tmax'],'avg':r['tavg']}, 'humidity':{'min':r['hmin'],'max':r['hmax'],'avg':r['havg']}}
