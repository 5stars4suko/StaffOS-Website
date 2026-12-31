"""Optional load smoke for authorized deployments only.
Run with: locust -f qa/locustfile.py --host http://localhost:8080
This checks public reads only: no login, no live staff mutations.
"""
from locust import HttpUser, task, between

class WebsiteUser(HttpUser):
    wait_time = between(1, 3)
    @task(5)
    def home(self):
        self.client.get("/")
        self.client.get("/marketing.css")
        self.client.get("/marketing.js")
    @task(2)
    def demo(self):
        self.client.get("/demo")
        self.client.get("/dashboard.js")
        self.client.get("/demo.js")
    @task
    def docs(self):
        self.client.get("/docs")
        self.client.get("/health")
