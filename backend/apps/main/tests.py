from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient


class CookieTokenAuthTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="refresh-user",
            password="test-password",
        )
        self.client = APIClient(enforce_csrf_checks=True)

    def get_csrf_token(self):
        response = self.client.get(reverse("csrf_token"))
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.client.cookies[settings.CSRF_COOKIE_NAME]["httponly"])
        return response.json()["csrfToken"]

    def sign_in(self, csrf_token):
        return self.client.post(
            reverse("user-signin"),
            {"username": "refresh-user", "password": "test-password"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

    def test_login_rotates_refresh_cookie_and_logout_revokes_it(self):
        csrf_token = self.get_csrf_token()
        login_response = self.sign_in(csrf_token)

        self.assertEqual(login_response.status_code, 200)
        self.assertIn("access", login_response.data)
        self.assertNotIn("refresh", login_response.data)

        cookie_name = settings.REFRESH_TOKEN_COOKIE_NAME
        refresh_cookie = self.client.cookies[cookie_name]
        self.assertTrue(refresh_cookie["httponly"])

        old_refresh = refresh_cookie.value
        refresh_response = self.client.post(
            reverse("token_refresh"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(refresh_response.status_code, 200)
        self.assertIn("access", refresh_response.data)
        self.assertNotIn("refresh", refresh_response.data)

        user_response = self.client.get(
            reverse("user-me-list"),
            HTTP_AUTHORIZATION=f"Bearer {refresh_response.data['access']}",
        )
        self.assertEqual(user_response.status_code, 200)
        self.assertEqual(user_response.data[0]["id"], self.user.pk)

        new_refresh = self.client.cookies[cookie_name].value
        self.assertNotEqual(old_refresh, new_refresh)

        self.client.cookies[cookie_name] = old_refresh
        replay_response = self.client.post(
            reverse("token_refresh"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(replay_response.status_code, 401)

        self.client.cookies[cookie_name] = new_refresh
        logout_response = self.client.post(
            reverse("token_logout"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(logout_response.status_code, 204)
        self.assertEqual(logout_response.cookies[cookie_name]["max-age"], 0)

        self.client.cookies[cookie_name] = new_refresh
        denied_refresh = self.client.post(
            reverse("token_refresh"),
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(denied_refresh.status_code, 401)

    def test_login_and_refresh_require_csrf_header(self):
        self.get_csrf_token()
        login_response = self.client.post(
            reverse("user-signin"),
            {"username": "refresh-user", "password": "test-password"},
            format="json",
        )
        self.assertEqual(login_response.status_code, 403)

        csrf_token = self.get_csrf_token()
        login_response = self.sign_in(csrf_token)
        self.assertEqual(login_response.status_code, 200)

        refresh_response = self.client.post(
            reverse("token_refresh"),
            {},
            format="json",
        )
        self.assertEqual(refresh_response.status_code, 403)
