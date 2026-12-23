"""Confirmation d'une chute à partir des prédictions image par image."""


class FallConfirmer:
    """Confirme une chute vue pendant `confirm` secondes, puis attend `cooldown` secondes."""

    def __init__(self, confirm=5.0, cooldown=30.0):
        self.confirm = confirm
        self.cooldown = cooldown
        self.started = None
        self.blocked_until = float("-inf")

    def update(self, is_fall, now):
        if now < self.blocked_until:
            return False
        if not is_fall:
            self.started = None
            return False
        if self.started is None:
            self.started = now
        if now - self.started < self.confirm:
            return False
        self.started = None
        self.blocked_until = now + self.cooldown
        return True
