from channels.generic.websocket import AsyncJsonWebsocketConsumer


class TaskNotificationConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        self.group_name = f"task-notifications-{user.pk}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def notification_created(self, event):
        notification = event.get("notification")
        if notification is not None:
            await self.send_json(notification)
