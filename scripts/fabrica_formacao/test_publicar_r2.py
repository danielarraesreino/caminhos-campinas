import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from publicar_r2 import (  # noqa: E402
	build_rclone_cmd,
	build_rclone_env_from_keychain,
	inspect_setup,
)


class PublicarR2Tests(unittest.TestCase):
	def test_build_rclone_env_from_keychain_derives_sha256_and_rclone_vars(self) -> None:
		fake_secrets = {
			("cloudflare-r2-caminhos", "api"): "tok-exemplo-nao-real-1234567890",
			("cloudflare-r2-caminhos", "access_key_id"): "access-key-exemplo-1234",
			("cloudflare-r2-caminhos", "account_id"): "account-id-exemplo-5678",
		}
		env = build_rclone_env_from_keychain(
			"r2_caminhos",
			lookup_fn=lambda svc, acct: fake_secrets.get((svc, acct)),
		)
		self.assertIsNotNone(env)
		assert env is not None
		expected_sha = hashlib.sha256(b"tok-exemplo-nao-real-1234567890").hexdigest()
		self.assertEqual(env["RCLONE_CONFIG_R2_CAMINHOS_TYPE"], "s3")
		self.assertEqual(env["RCLONE_CONFIG_R2_CAMINHOS_PROVIDER"], "Cloudflare")
		self.assertEqual(
			env["RCLONE_CONFIG_R2_CAMINHOS_ACCESS_KEY_ID"],
			"access-key-exemplo-1234",
		)
		self.assertEqual(env["RCLONE_CONFIG_R2_CAMINHOS_SECRET_ACCESS_KEY"], expected_sha)
		self.assertEqual(
			env["RCLONE_CONFIG_R2_CAMINHOS_ENDPOINT"],
			"https://account-id-exemplo-5678.r2.cloudflarestorage.com",
		)
		self.assertEqual(env["RCLONE_CONFIG_R2_CAMINHOS_ACL"], "private")

	def test_build_rclone_env_returns_none_when_secret_missing(self) -> None:
		partial = {("cloudflare-r2-caminhos", "api"): "tok"}
		self.assertIsNone(
			build_rclone_env_from_keychain(
				"r2_caminhos",
				lookup_fn=lambda svc, acct: partial.get((svc, acct)),
			)
		)

	def test_inspect_setup_reports_keychain_ready_without_leaking_secrets(self) -> None:
		fake_secrets = {
			("cloudflare-r2-caminhos", "api"): "SECRET_DO_NOT_LEAK",
			("cloudflare-r2-caminhos", "access_key_id"): "ACCESS_KEY_DO_NOT_LEAK",
			("cloudflare-r2-caminhos", "account_id"): "ACCOUNT_ID_DO_NOT_LEAK",
		}
		with tempfile.TemporaryDirectory() as tmp:
			tmp_path = Path(tmp)
			media_dir = tmp_path / "formacao-midias"
			(media_dir / "o-estar-na-rua").mkdir(parents=True)
			videos_dir = tmp_path / "videos"
			videos_dir.mkdir()
			(videos_dir / "percalco_chuva.mp4").write_bytes(b"mp4")

			report = inspect_setup(
				media_dir,
				videos_dir,
				"r2_caminhos:caminhos-brasil-midias",
				cities_dir=media_dir,
				rclone_bin=tmp_path / "missing-rclone",
				lookup_fn=lambda svc, acct: fake_secrets.get((svc, acct)),
			)

		self.assertTrue(report["keychain_ready"])
		self.assertTrue(report["remote_ready"])
		self.assertEqual(report["formacao_modules_ready"], ["o-estar-na-rua"])
		self.assertEqual(report["game_videos_ready"], ["percalco_chuva.mp4"])
		serialized = json.dumps(report)
		self.assertNotIn("SECRET_DO_NOT_LEAK", serialized)
		self.assertNotIn("ACCESS_KEY_DO_NOT_LEAK", serialized)

	def test_build_rclone_cmd_supports_cities_subdir_and_cache(self) -> None:
		cmd = build_rclone_cmd(
			Path("/tmp/cities"),
			"r2_caminhos:caminhos-brasil-midias",
			remote_subdir="cities",
			cache_control="public, max-age=86400",
			dry_run=True,
		)
		self.assertIn("r2_caminhos:caminhos-brasil-midias/cities", cmd)
		self.assertIn("Cache-Control: public, max-age=86400", cmd)
		self.assertIn("--dry-run", cmd)


if __name__ == "__main__":
	unittest.main()
