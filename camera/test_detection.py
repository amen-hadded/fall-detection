from detection import FallConfirmer


def test_a_short_fall_is_ignored():
    confirmer = FallConfirmer()
    assert not confirmer.update(True, 0)
    assert not confirmer.update(False, 3)
    assert not confirmer.update(True, 4)
    assert not confirmer.update(True, 8.9)


def test_a_long_fall_is_reported_once():
    confirmer = FallConfirmer()
    reports = [t for t in range(0, 45) if confirmer.update(True, t)]
    assert reports == [5, 40]
