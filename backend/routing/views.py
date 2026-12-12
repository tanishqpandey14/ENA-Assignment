from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .services import analyze_truck_routes


@api_view(["GET"])
def health_check_view(request):
    return Response({"status": "ok", "service": "spotter-weather-router"})


@api_view(["POST"])
def analyze_routes_view(request):
    data = request.data
    origin = data.get("origin", "").strip()
    destination = data.get("destination", "").strip()
    departure_time = data.get("departure_time")
    load_weight = float(data.get("load_weight", 20000))
    sample_interval = int(data.get("sample_interval", 25))

    if not origin or not destination or not departure_time:
        return Response(
            {"error": "origin, destination, and departure_time are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if sample_interval not in (10, 25, 50):
        return Response(
            {"error": "sample_interval must be 10, 25, or 50 miles."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = analyze_truck_routes(
            origin_text=origin,
            destination_text=destination,
            departure_iso=departure_time,
            load_weight_lbs=load_weight,
            sample_interval_miles=sample_interval,
        )
        return Response(result, status=status.HTTP_200_OK)
    except Exception as exc:
        return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
