import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from otimizar_midias import (  # noqa: E402
	optimize_audio_voice,
	optimize_media_in_dir,
	optimize_pdf_slides,
	optimize_video_stillimage,
)


class OtimizarMidiasTests(unittest.TestCase):
	def test_pilot_o_estar_na_rua_is_protected(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			pilot_dir = Path(tmp) / "o-estar-na-rua"
			pilot_dir.mkdir(parents=True)
			fake_pdf = pilot_dir / "slides.pdf"
			Image.new("RGB", (400, 200), color=(30, 30, 30)).save(fake_pdf, "PDF")
			before = fake_pdf.read_bytes()

			report = optimize_media_in_dir(pilot_dir)

			self.assertTrue(report["skipped"])
			self.assertEqual(report["processed"], [])
			self.assertEqual(fake_pdf.read_bytes(), before)

	def test_optimize_video_audio_and_pdf_in_module2_dir(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			mod2_dir = Path(tmp) / "o-retrato-real-no-brasil"
			mod2_dir.mkdir(parents=True)

			mp4_path = mod2_dir / "video_mod02.mp4"
			subprocess.run(
				[
					"ffmpeg",
					"-y",
					"-v",
					"error",
					"-f",
					"lavfi",
					"-i",
					"testsrc=size=1280x720:rate=24:duration=1",
					"-f",
					"lavfi",
					"-i",
					"sine=frequency=440:sample_rate=44100:duration=1",
					"-c:v",
					"libx264",
					"-crf",
					"15",
					"-pix_fmt",
					"yuv420p",
					"-c:a",
					"aac",
					str(mp4_path),
				],
				check=True,
			)

			m4a_path = mod2_dir / "podcast_mod02.m4a"
			subprocess.run(
				[
					"ffmpeg",
					"-y",
					"-v",
					"error",
					"-f",
					"lavfi",
					"-i",
					"sine=frequency=330:sample_rate=44100:duration=1",
					"-c:a",
					"aac",
					"-b:a",
					"192k",
					str(m4a_path),
				],
				check=True,
			)

			pdf_path = mod2_dir / "slides_mod02.pdf"
			p1 = Image.new("RGB", (640, 360), color=(20, 40, 80))
			p2 = Image.new("RGB", (640, 360), color=(220, 220, 220))
			p1.save(pdf_path, "PDF", resolution=72.0, save_all=True, append_images=[p2])

			vid_res = optimize_video_stillimage(mp4_path)
			aud_res = optimize_audio_voice(m4a_path)
			pdf_res = optimize_pdf_slides(pdf_path)

			self.assertTrue(vid_res["ok"])
			self.assertEqual(vid_res["width"], 1280)
			self.assertEqual(vid_res["height"], 720)
			self.assertTrue(aud_res["ok"])
			self.assertGreater(aud_res["size_after"], 0)
			self.assertTrue(pdf_res["ok"])
			self.assertEqual(pdf_res["pages"], 2)


if __name__ == "__main__":
	unittest.main()
