from django.urls import path
from . import views

urlpatterns = [
    # 问题相关
    path('questions/', views.QuestionListCreateView.as_view(), name='question-list-create'),
    path('questions/<int:question_id>/', views.QuestionDetailView.as_view(), name='question-detail'),
    path('questions/<int:question_id>/answers/', views.AnswerListCreateView.as_view(), name='answer-list-create'),
    
    # 答案相关
    path('answers/<int:answer_id>/', views.AnswerDetailView.as_view(), name='answer-detail'),
    path('answers/<int:answer_id>/accept/', views.AnswerAcceptView.as_view(), name='answer-accept'),
]
