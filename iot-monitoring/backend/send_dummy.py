import argparse
import time
import requests

p=argparse.ArgumentParser()
p.add_argument('--url',default='http://127.0.0.1:5000')
p.add_argument('--interval',type=float,default=10)
a=p.parse_args()
if a.interval<0: p.error('interval tidak boleh negatif')
rows=[(25,60,'OFF'),(30,62,'ON'),(32,65,'ON'),(29,63,'ON'),(28,61,'OFF'),(27,60,'OFF'),(29,62,'OFF')]
for i,(t,h,f) in enumerate(rows):
    response=requests.post(a.url.rstrip('/')+'/api/telemetry',json={'temperature':t,'humidity':h,'fan_status':f},timeout=15)
    print(response.status_code,response.text,flush=True)
    response.raise_for_status()
    if i<len(rows)-1: time.sleep(a.interval)
