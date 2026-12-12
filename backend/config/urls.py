from django.urls import path
from routing.views import analyze_routes_view, health_check_view

urlpatterns = [
    path("", health_check_view, name="health-check"),
    path("api/routes/analyze/", analyze_routes_view, name="analyze-routes"),
]