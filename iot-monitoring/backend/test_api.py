import unittest
import tempfile
from pathlib import Path
from app import create_app

class TestAPI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.client = create_app(Path(self.temp.name)/'test.db').test_client()
    def post(self, t=30, h=60, f='ON'):
        return self.client.post('/api/telemetry',json={'temperature':t,'humidity':h,'fan_status':f})
    def test_health(self):
        self.assertEqual(self.client.get('/').status_code,200)
    def test_empty(self):
        self.assertIsNone(self.client.get('/api/latest').json['data'])
        self.assertEqual(self.client.get('/api/statistics').json['data']['count'],0)
    def test_insert_latest(self):
        self.assertEqual(self.post().status_code,201)
        self.assertEqual(self.client.get('/api/latest').json['data']['temperature'],30)
    def test_invalid(self):
        for t,h,f in [(81,60,'ON'),(30,101,'ON'),(30,60,'X'),('30',60,'ON'),(True,60,'ON')]:
            self.assertEqual(self.post(t,h,f).status_code,400)
        self.assertEqual(self.client.post('/api/telemetry',json={}).status_code,400)
        self.assertEqual(self.client.get('/api/statistics').json['data']['count'],0)
    def test_history_statistics(self):
        self.post(25,60,'OFF'); self.post(32,70,'ON')
        rows=self.client.get('/api/history?limit=1').json['data']
        self.assertEqual(len(rows),1); self.assertEqual(rows[0]['temperature'],32)
        stats=self.client.get('/api/statistics').json['data']
        self.assertEqual(stats['count'],2)
        self.assertEqual(stats['temperature'],{'min':25,'max':32,'avg':28.5})
        self.assertEqual(stats['humidity']['avg'],65)
    def test_malformed(self):
        self.assertEqual(self.client.post('/api/telemetry',data='{',content_type='application/json').status_code,400)
        self.assertEqual(self.client.post('/api/telemetry',data='x').status_code,415)
    def test_limit(self):
        for value in ('0','1001','abc'):
            self.assertEqual(self.client.get('/api/history?limit='+value).status_code,400)

if __name__=='__main__': unittest.main(verbosity=2)
