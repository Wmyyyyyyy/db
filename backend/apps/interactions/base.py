from rest_framework.views import APIView
from django.db import transaction, models


class BaseInteractionView(APIView):
    """交互操作基类"""
    interaction_type = None  # 'like', 'collect', 'follow', 'subscribe'
    model = None  # 交互模型

    def get_content_model(self, content_type=None):
        """获取内容模型（子类需实现或设置self.content_model）"""
        return getattr(self, 'content_model', None)

    def get_count_field(self, content_type=None):
        """获取计数子段（子类需实现或设置self.count_field）"""
        return getattr(self, 'count_field', None)

    def create_interaction(self, user, **kwargs):
        """创建交互记录"""
        content_type = kwargs.get('content_type')
        content_id = kwargs.get('content_id')
        
        content_model = self.get_content_model(content_type)
        count_field = self.get_count_field(content_type)

        with transaction.atomic():
            # 1. 创建记录
            interaction = self.model.objects.create(user=user, **kwargs)

            # 2. 更新计数
            if content_model and count_field:
                content_model.objects.filter(
                    id=content_id
                ).update(
                    **{count_field: models.F(count_field) + 1}
                )

            # 3. 获取内容对象（用于通知和推送）
            content_object = None
            if content_model:
                content_object = content_model.objects.filter(id=content_id).first()

            # 4. 发送通知
            self.send_notification(user, interaction, content_object)

            # 5. 实时推送
            self.broadcast_update(interaction, content_object)

            return interaction

    def delete_interaction(self, user, **kwargs):
        """删除交互记录"""
        content_type = kwargs.get('content_type')
        content_id = kwargs.get('content_id')
        
        # 如果kwargs中没有content_type/id，尝试从交互对象中获取（如果已获取）
        # 但通常我们先获取交互对象
        
        with transaction.atomic():
            try:
                interaction = self.model.objects.get(user=user, **kwargs)
            except self.model.DoesNotExist:
                return None

            # 获取类型和ID（如果kwargs里没有，从对象获取）
            if not content_type and hasattr(interaction, 'content_type'):
                content_type = interaction.content_type
            if not content_id and hasattr(interaction, 'content_id'):
                content_id = interaction.content_id

            content_model = self.get_content_model(content_type)
            count_field = self.get_count_field(content_type)

            # 更新计数
            if content_model and count_field:
                content_model.objects.filter(
                    id=content_id
                ).update(
                    **{count_field: models.F(count_field) - 1}
                )
            
            # 获取内容对象（用于推送）
            content_object = None
            if content_model:
                content_object = content_model.objects.filter(id=content_id).first()

            interaction.delete()
            
            # 实时推送
            # 注意：删除后 interaction 对象可能部分失效，但 ID 还在
            self.broadcast_update(interaction, content_object, is_delete=True)
            
            return True

    def send_notification(self, user, interaction, content_object=None):
        """发送通知（子类可重写）"""
        pass

    def broadcast_update(self, interaction, content_object=None, is_delete=False):
        """实时推送更新（子类可重写）"""
        pass