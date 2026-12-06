import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from remover_logo_notebooklm import (  # noqa: E402
	strip_logo_image,
	strip_logo_pdf,
	strip_logo_video,
	strip_logos_in_dir,
)


class RemoverLogoNotebookLMTests(unittest.TestCase):
	def test_pilot_o_estar_na_rua_is_protected(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			pilot_dir = Path(tmp) / "o-estar-na-rua"
			pilot_dir.mkdir(parents=True)
			png_path = pilot_dir / "infografico_mod01.png"
			Image.new("RGB", (640, 360), color=(240, 240, 240)).save(png_path)
			original_bytes = png_path.read_bytes()

			report = strip_logos_in_dir(pilot_dir)

			self.assertTrue(report["skipped"])
			self.assertIn("Módulo 1", report["reason"])
			self.assertEqual(report["processed"], [])
			self.assertEqual(png_path.read_bytes(), original_bytes)

	def test_strip_logo_image_infographic_cleans_watermark_and_preserves_alpha(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			mod2_dir = Path(tmp) / "o-retrato-real-no-brasil"
			mod2_dir.mkdir(parents=True)
			png_path = mod2_dir / "infografico_mod02.png"

			w, h = 2752, 1536
			arr = np.zeros((h, w, 4), dtype=np.uint8)
			arr[:, :, 0] = 240
			arr[:, :, 1] = 238
			arr[:, :, 2] = 232
			arr[:, :, 3] = 255
			# Alpha personalizado para validar preservação intacta do canal alfa
			arr[1508:1524, 2550:2740, 3] = 200
			# Bloco escuro simulando "[ícone] Gemini Notebook" no canto inferior direito
			arr[1508:1522, 2555:2738, :3] = 20
			Image.fromarray(arr, mode="RGBA").save(png_path)

			report = strip_logos_in_dir(mod2_dir)

			self.assertFalse(report["skipped"])
			self.assertEqual(len(report["processed"]), 1)
			self.assertTrue(report["processed"][0]["ok"])

			with Image.open(png_path) as out_im:
				self.assertEqual(out_im.size, (w, h))
				self.assertEqual(out_im.mode, "RGBA")
				out_arr = np.array(out_im)

			cleaned_patch = out_arr[1508:1522, 2555:2738, :3]
			self.assertGreater(float(cleaned_patch.mean()), 225.0)
			self.assertTrue(np.all(out_arr[1508:1524, 2550:2740, 3] == 200))

	def test_strip_logo_pdf_removes_watermark_across_all_pages(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			tmp_dir = Path(tmp)
			pdf_path = tmp_dir / "slides_mod02.pdf"

			w, h = 1376, 768
			pages: list[Image.Image] = []
			for idx in range(2):
				arr = np.zeros((h, w, 3), dtype=np.uint8)
				arr[:, :] = (16, 22, 34) if idx == 0 else (24, 28, 38)
				# Marca d'água branca no canto inferior direito dentro da caixa slide
				arr[748:758, 1265:1365] = (255, 255, 255)
				pages.append(Image.fromarray(arr, mode="RGB"))

			pages[0].save(
				pdf_path,
				"PDF",
				resolution=72.0,
				save_all=True,
				append_images=pages[1:],
				quality=95,
			)

			res = strip_logo_pdf(pdf_path, dpi=72, quality=95)
			self.assertTrue(res["ok"])
			self.assertEqual(res["pages"], 2)

			verify_dir = tmp_dir / "rendered_after"
			verify_dir.mkdir()
			gs_proc = subprocess.run(
				[
					"gs",
					"-q",
					"-dNOPAUSE",
					"-dBATCH",
					"-sDEVICE=png16m",
					"-r72",
					f"-sOutputFile={verify_dir / 'after_%04d.png'}",
					str(pdf_path),
				],
				capture_output=True,
				text=True,
				check=False,
			)
			self.assertEqual(gs_proc.returncode, 0, gs_proc.stderr)
			rendered = sorted(verify_dir.glob("after_*.png"))
			self.assertEqual(len(rendered), 2)

			for rendered_page in rendered:
				with Image.open(rendered_page) as rim:
					rarr = np.array(rim.convert("RGB"))
				patch = rarr[748:758, 1265:1365]
				self.assertLess(float(patch.mean()), 50.0)

	def test_strip_logo_video_delogo_cleans_watermark(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			tmp_dir = Path(tmp)
			mp4_path = tmp_dir / "video_mod02.mp4"
			frame_before = tmp_dir / "before.png"
			frame_after = tmp_dir / "after.png"

			mk_cmd = [
				"ffmpeg",
				"-y",
				"-v",
				"error",
				"-f",
				"lavfi",
				"-i",
				"color=c=#F4F4F4:s=1280x720:r=24:d=1",
				"-f",
				"lavfi",
				"-i",
				"anullsrc=r=44100:cl=stereo",
				"-t",
				"1",
				"-vf",
				"drawbox=x=1145:y=693:w=126:h=16:color=#111111:t=fill",
				"-c:v",
				"libx264",
				"-pix_fmt",
				"yuv420p",
				"-c:a",
				"aac",
				str(mp4_path),
			]
			mk_proc = subprocess.run(mk_cmd, capture_output=True, text=True, check=False)
			self.assertEqual(mk_proc.returncode, 0, mk_proc.stderr)

			subprocess.run(
				[
					"ffmpeg",
					"-y",
					"-v",
					"error",
					"-ss",
					"0.2",
					"-i",
					str(mp4_path),
					"-frames:v",
					"1",
					str(frame_before),
				],
				check=True,
			)
			with Image.open(frame_before) as bim:
				before_patch = np.array(bim.convert("RGB"))[695:707, 1150:1265]
			self.assertLess(float(before_patch.mean()), 60.0)

			res = strip_logo_video(mp4_path)
			self.assertTrue(res["ok"])
			self.assertEqual(res["width"], 1280)
			self.assertEqual(res["height"], 720)
			self.assertEqual(res["codec"], "h264")

			subprocess.run(
				[
					"ffmpeg",
					"-y",
					"-v",
					"error",
					"-ss",
					"0.2",
					"-i",
					str(mp4_path),
					"-frames:v",
					"1",
					str(frame_after),
				],
				check=True,
			)
			with Image.open(frame_after) as aim:
				after_patch = np.array(aim.convert("RGB"))[695:707, 1150:1265]
			self.assertGreater(float(after_patch.mean()), 190.0)

			# Confere também que strip_logo_image direto aceita preset="slide"
			slide_png = tmp_dir / "slide_single.png"
			arr = np.full((768, 1376, 3), 24, dtype=np.uint8)
			arr[748:758, 1265:1365] = 250
			Image.fromarray(arr, mode="RGB").save(slide_png)
			s_res = strip_logo_image(slide_png, preset="slide")
			self.assertTrue(s_res["ok"])
			with Image.open(slide_png) as sim:
				self.assertLess(float(np.array(sim)[748:758, 1265:1365].mean()), 45.0)
			_ = json.dumps(s_res)


if __name__ == "__main__":
	unittest.main()
