import pytest
from pytest_socket import disable_socket, enable_socket


@pytest.fixture(autouse=True)
def _no_network():  # type: ignore[no-untyped-def]
    """Unit tests never touch the network (spec 13.2 rule 1)."""
    disable_socket(allow_unix_socket=True)
    yield
    enable_socket()
