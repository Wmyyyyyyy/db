from rest_framework.views import exception_handler
from rest_framework.response import Response


def custom_exception_handler(exc, context):
    """Custom exception handler for consistent error responses"""
    response = exception_handler(exc, context)
    
    if response is not None:
        custom_response_data = {
            'code': response.status_code,
            'message': str(exc),
            'errors': response.data if isinstance(response.data, dict) else {'detail': response.data}
        }
        return Response(custom_response_data, status=response.status_code)
    
    return response
