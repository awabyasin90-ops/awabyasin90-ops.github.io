import os,tempfile,json,unittest,io,time
from unittest.mock import patch
from pathlib import Path
_temp=tempfile.TemporaryDirectory();os.environ['PORTFOLIO_DATA']=_temp.name;os.environ['ADMIN_PASSWORD']='test-password-for-portfolio-123';os.environ.pop('PORTFOLIO_AUTO_PUSH',None);os.environ['PORTFOLIO_EMAIL_MODE']='capture'
from fastapi.testclient import TestClient
from PIL import Image
from app.main import app,db,ROOT
BASE=json.loads((ROOT/'data/initial.json').read_text())
class PortfolioTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
        with db() as c:
            for table in ('attempts','sessions','email_outbox','messages','revisions'):c.execute('DELETE FROM '+table)
            for key in ('draft','published'):c.execute('UPDATE settings SET value=? WHERE key=?',(json.dumps(BASE),key))
    def login(self):
        response=self.client.post('/api/login',json={'password':os.environ['ADMIN_PASSWORD']});self.assertEqual(response.status_code,200)
        return {'X-CSRF-Token':response.json()['csrf']}
    def test_admin_is_authenticated_and_no_public_navigation(self):
        self.assertEqual(self.client.get('/api/admin/content').status_code,401)
        self.assertEqual(self.client.get('/lab').status_code,401)
        self.assertEqual(self.client.get('/preview').status_code,401)
        page=self.client.get('/');self.assertEqual(page.status_code,200);self.assertNotIn('href="/admin"',page.text)
        self.assertIn('frame-ancestors',page.headers['content-security-policy'])
    def test_draft_publish_visibility_and_restore(self):
        headers=self.login();draft=json.loads(json.dumps(BASE));draft['profile']['intro']='An updated introduction.'
        draft['projects']=[{'id':'hidden-build','title':'Private prototype','visible':False,'summary':'Not for public view','tags':[]}]
        self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,200)
        self.assertNotEqual(self.client.get('/api/site').json()['profile']['intro'],draft['profile']['intro'])
        with patch('app.main.publish_job'):
            response=self.client.post('/api/admin/publish',headers=headers)
            from app.main import PUBLISH_LOCK
            if PUBLISH_LOCK.locked():PUBLISH_LOCK.release()
        self.assertEqual(response.status_code,200)
        published=self.client.get('/api/site').json();self.assertEqual(published['profile']['intro'],draft['profile']['intro']);self.assertEqual(published['projects'],[])
        revisions=self.client.get('/api/admin/revisions').json();self.assertTrue(revisions)
        self.client.post('/api/admin/restore/'+str(revisions[0]['id']),headers=headers)
        self.assertEqual(self.client.get('/api/admin/content').json()['profile']['intro'],BASE['profile']['intro'])
        self.assertEqual(self.client.get('/api/site').json()['profile']['intro'],draft['profile']['intro'])
    def test_csrf_origin_logout(self):
        headers=self.login();self.assertEqual(self.client.put('/api/admin/content',json=BASE).status_code,403)
        self.assertEqual(self.client.put('/api/admin/content',json=BASE,headers={**headers,'Origin':'https://unrelated.example'}).status_code,403)
        self.assertEqual(self.client.post('/api/logout',headers=headers).status_code,200)
        self.assertEqual(self.client.get('/api/admin/content').status_code,401)
    def test_uploads_private_until_published(self):
        headers=self.login();image=io.BytesIO();Image.new('RGB',(20,20)).save(image,'PNG')
        response=self.client.post('/api/admin/upload',headers=headers,files={'file':('portrait.png',image.getvalue(),'image/png')});self.assertEqual(response.status_code,200)
        url=response.json()['url'];self.assertTrue(url.endswith('.webp'));self.assertEqual(self.client.get(url).status_code,200)
        guest=TestClient(app);self.assertEqual(guest.get(url).status_code,401)
        draft=json.loads(json.dumps(BASE));draft['profile']['portrait']=url
        with db() as c:c.execute("UPDATE settings SET value=? WHERE key='published'",(json.dumps(draft),))
        self.assertEqual(guest.get(url).status_code,200)
        self.assertEqual(self.client.post('/api/admin/upload',headers=headers,files={'file':('bad.svg',b'<svg onload="alert(1)"/>','image/svg+xml')}).status_code,422)
    def test_invalid_content_and_duplicates(self):
        headers=self.login();draft=json.loads(json.dumps(BASE));draft['profile']['linkedin']='javascript:alert(1)'
        self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,422)
        draft=json.loads(json.dumps(BASE));draft['skills'].append(draft['skills'][0]);self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,422)
    def test_contact_validation_and_rate_limit(self):
        message={'name':'A visitor','email':'person@example.com','message':'Hi'}
        self.assertEqual(self.client.post('/api/contact',json={**message,'message':''}).status_code,422)
        self.assertEqual(self.client.post('/api/contact',json={**message,'email':'bad'}).status_code,422)
        for _ in range(4):self.assertEqual(self.client.post('/api/contact',json=message).status_code,200)
        self.assertEqual(self.client.post('/api/contact',json=message).status_code,429)
        self.login();self.assertEqual(len(self.client.get('/api/admin/messages').json()),4)
    def test_emailjs_public_configuration(self):
        headers=self.login();draft=json.loads(json.dumps(BASE))
        draft['profile']['emailjs_template_id']='template_contact'
        draft['profile']['emailjs_public_key']=''
        self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,422)
        draft['profile']['emailjs_public_key']='public_test'
        self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,200)
        self.assertIn('https://api.emailjs.com',self.client.get('/').headers['content-security-policy'])
        draft['profile']['emailjs_service_id']='invalid service'
        self.assertEqual(self.client.put('/api/admin/content',headers=headers,json=draft).status_code,422)
    def test_contact_queue_is_private_atomic_and_deletes_with_message(self):
        message={'name':'Test visitor','email':'visitor@example.com','message':'Hi'}
        self.assertEqual(self.client.get('/api/admin/email-status').status_code,401)
        self.client.post('/api/contact',json={**message,'website':'bot'})
        with db() as c:self.assertEqual(c.execute('SELECT COUNT(*) FROM email_outbox').fetchone()[0],0)
        with patch('app.main.enqueue',side_effect=RuntimeError('database failure')):
            with self.assertRaises(RuntimeError):self.client.post('/api/contact',json=message)
        with db() as c:self.assertEqual(c.execute('SELECT COUNT(*) FROM messages').fetchone()[0],0)
        self.assertEqual(self.client.post('/api/contact',json=message).status_code,200)
        headers=self.login();inbox=self.client.get('/api/admin/messages').json()
        self.assertEqual(inbox[0]['confirmation_status'],'queued')
        self.assertEqual(inbox[0]['notification_status'],'queued')
        with db() as c:self.assertEqual(c.execute('SELECT COUNT(*) FROM email_outbox').fetchone()[0],2)
        self.assertEqual(self.client.get('/api/admin/email-status').json(),{'mode':'capture'})
        self.client.delete('/api/admin/messages/'+str(inbox[0]['id']),headers=headers)
        with db() as c:self.assertEqual(c.execute('SELECT COUNT(*) FROM email_outbox').fetchone()[0],0)
    def test_contact_rejects_recipient_lists_and_header_injection(self):
        for email in ('a@example.com,b@example.com','a@example.com\r\nBcc: b@example.com','Name<a@example.com>'):
            self.assertEqual(self.client.post('/api/contact',json={'name':'A','email':email,'message':'Hi'}).status_code,422)
    def test_running_app_processes_both_emails_without_external_delivery(self):
        with TestClient(app) as running:
            response=running.post('/api/contact',json={'name':'Local preview','email':'local-test@example.com','message':'Hi'})
            self.assertEqual(response.status_code,200)
            statuses=[]
            deadline=time.monotonic()+3
            while time.monotonic()<deadline:
                with db() as c:statuses=[r[0] for r in c.execute('SELECT status FROM email_outbox')]
                if statuses==['captured','captured']:break
                time.sleep(.02)
            self.assertEqual(statuses,['captured','captured'])
    def test_static_export_excludes_admin_and_uses_root_path(self):
        from scripts.export_site import export
        with tempfile.TemporaryDirectory() as d:
            export(d);p=Path(d);html=(p/'index.html').read_text()
            self.assertIn('data-static="true"',html);self.assertIn('data-base=""',html)
            self.assertIn('src="/static/app.js',html)
            self.assertNotIn('/Portfolio/',html)
            self.assertFalse((p/'admin.html').exists());self.assertFalse((p/'static/admin.js').exists());self.assertFalse((p/'portfolio.sqlite3').exists())
            projects=json.loads((p/'content.json').read_text())['projects']
            robot=next(item for item in projects if item['id']=='autonomous-industrial-safety-robot')
            self.assertTrue((p/robot['image'].lstrip('/')).exists())
            self.assertTrue((p/robot['explorer'].lstrip('/')).exists())
            self.assertTrue((p/'static/graduation/placement-assets/graduation-preview.glb').exists())
if __name__=='__main__':unittest.main()
