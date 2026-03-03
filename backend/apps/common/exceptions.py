from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import logging

logger = logging.getLogger(__name__)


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
    
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    
    return Response(
        {
            'code': 500,
            'message': '服务器内部错误',
            'errors': {'detail': '服务器内部错误，请稍后重试'}
        },
        status=status.HTTP_500_INTERNAL_SERVER_ERROR
    )
