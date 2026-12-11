import database as db
from contextlib import closing
with closing(db.connect()) as conn:
    print('ID | Suhu | Kelembapan | Kipas | Timestamp')
    for row in conn.execute('SELECT * FROM telemetry ORDER BY id'):
        print(' | '.join(str(x) for x in row))
    print('Jumlah:',conn.execute('SELECT COUNT(*) FROM telemetry').fetchone()[0])
