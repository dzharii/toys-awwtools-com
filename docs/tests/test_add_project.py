import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import xml.etree.ElementTree as ET


DOCS = Path(__file__).resolve().parents[1]


class AddProjectTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="add-project-test-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.project = self.root / "public" / "2026-12-04-test-project"
        self.project.mkdir(parents=True)
        (self.project / "index.html").write_text("<h1>Test</h1>")
        (self.project / "readme.md").write_text("# Test\n")
        shutil.copyfile(DOCS / "Add-Project.ps1", self.root / "Add-Project.ps1")
        self.html = (
            '<section class="project-section">\n<h1>Toys</h1>\n'
            '<ul class="project-list">\n'
            '    <!-- ADD-PROJECT:TOYS -->\n</ul>\n</section>\n'
        )
        self.rss = (
            '<rss version="2.0"><channel>\n'
            '<lastBuildDate>Thu, 03 Dec 2026 12:00:00 GMT</lastBuildDate>\n'
            '<!-- ADD-PROJECT:RSS -->\n</channel></rss>\n'
        )
        (self.root / "index.html").write_text(self.html)
        (self.root / "rss.xml").write_text(self.rss)
        self.env = dict(os.environ, INSIDE_EMACS="30.2,eshell", TERM="xterm")
        for key in ("TMPDIR", "TMP", "TEMP"):
            self.env[key] = str(self.root)

    def run_publisher(self, answers, *args, env=None):
        result = subprocess.run(
            ["pwsh", "-NoLogo", "-NoProfile", "-File",
             str(self.root / "Add-Project.ps1"), *args],
            input=answers, text=True, capture_output=True,
            cwd=self.project, env=env or self.env, timeout=20,
        )
        self.assertNotIn("\x1b", result.stdout)
        if result.returncode == 0:
            self.assertNotIn("\x1b", result.stderr)
        return result

    def publish_answers(self, title=""):
        return "\n".join([
            "Y", "1", title, "1", "browser utility",
            "formats text", "inspect results", "A", "", "Y", "",
        ])

    def assert_unchanged(self):
        self.assertEqual((self.root / "index.html").read_text(), self.html)
        self.assertEqual((self.root / "rss.xml").read_text(), self.rss)

    def test_eshell_publishes_folder_title_despite_old_draft(self):
        normalized = str(self.project).rstrip("/\\").lower()
        key = hashlib.sha256(normalized.encode()).hexdigest()[:24]
        (self.root / f"add-project-{key}.json").write_text(json.dumps({
            "field:general:Display title": "Old short title",
        }))
        result = self.run_publisher(self.publish_answers())
        self.assertEqual(result.returncode, 0, result.stderr)
        title = self.project.name
        self.assertIn(f">{title}</a>", (self.root / "index.html").read_text())
        item = ET.parse(self.root / "rss.xml").find("./channel/item")
        self.assertEqual(item.findtext("title"), title)
        self.assertEqual(item.findtext("pubDate"), "Fri, 04 Dec 2026 12:00:00 GMT")

    def test_custom_title_is_still_available(self):
        result = self.run_publisher(self.publish_answers("Custom title"))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(">Custom title</a>", (self.root / "index.html").read_text())

    def test_dumb_terminal_dry_run_does_not_publish(self):
        env = dict(self.env, INSIDE_EMACS="", TERM="dumb")
        result = self.run_publisher(self.publish_answers(), "-DryRun", env=env)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("DRY RUN", result.stdout)
        self.assert_unchanged()

    def test_explicit_plain_input_reprompts_invalid_choice(self):
        env = dict(self.env, INSIDE_EMACS="", TERM="xterm")
        result = self.run_publisher("invalid\nQ\n", "-PlainInput", env=env)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Choose: Y, C, Q", result.stdout)
        self.assert_unchanged()

    def test_end_of_input_fails_without_publishing(self):
        result = self.run_publisher("Y\n1\n")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Input ended", result.stdout + result.stderr)
        self.assert_unchanged()

    def test_normal_terminal_can_still_cancel(self):
        env = dict(self.env, INSIDE_EMACS="", TERM="xterm")
        result = self.run_publisher("Q\n", env=env)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Cancelled", result.stdout)
        self.assert_unchanged()

    def test_plain_input_restores_rendering_after_cancel_and_error(self):
        publisher = str(self.root / "Add-Project.ps1").replace("'", "''")
        command = (
            "$before = $PSStyle.OutputRendering; "
            f"& '{publisher}' -PlainInput; "
            "if ($PSStyle.OutputRendering -ne $before) { throw 'Cancel leaked style' }; "
            f"try {{ & '{publisher}' -PlainInput }} "
            "catch { if ($_.Exception.Message -notlike 'Input ended*') { throw } }; "
            "if ($PSStyle.OutputRendering -ne $before) { throw 'Error leaked style' }; "
            "exit 0"
        )
        result = subprocess.run(
            ["pwsh", "-NoLogo", "-NoProfile", "-Command", command],
            input="Q\n", text=True, capture_output=True,
            cwd=self.project, env=self.env, timeout=20,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Input ended", result.stdout)
        self.assert_unchanged()


if __name__ == "__main__":
    unittest.main()
