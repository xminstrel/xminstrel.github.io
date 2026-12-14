"""Exercise the homepage activity counts with a disposable Git history."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

from hooks import recent_notes


class ActivityTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.docs = self.root / 'docs'
        self.docs.mkdir()
        self.git('init', '-q', '-b', 'main')

    def git(self, *args, when='2026-06-01T00:00:00Z'):
        env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
        env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM='1',
                   GIT_AUTHOR_DATE='2026-05-01T00:00:00Z', GIT_COMMITTER_DATE=when)
        subprocess.run(
            ['git', '-c', 'user.name=Test', '-c', 'user.email=test@example.org', *args],
            cwd=self.root, env=env, check=True, capture_output=True,
        )

    def commit(self, when, changes):
        for name, text in changes.items():
            (self.docs / name).write_text(text, encoding='utf-8')
        self.git('add', '--all', 'docs')
        self.git('commit', '-qm', 'update', when=when)

    def activity(self, *paths):
        return recent_notes._git_activity(self.root, self.docs, [{'src': p} for p in paths])

    def test_counts_each_public_note_per_commit_across_beijing_midnight(self):
        self.commit('2026-06-01T15:50:00Z', {'笔记 1.md': 'a', '力学.md': 'b', '草稿.md': 'c'})
        self.commit('2026-06-01T15:59:59Z', {'笔记 1.md': 'aa'})
        self.commit('2026-06-01T16:00:00Z', {'笔记 1.md': 'aaa'})
        self.commit('2026-06-03T00:00:00Z', {'草稿.md': 'cc', 'style.css': 'body {}'})
        self.assertEqual(self.activity('笔记 1.md', '力学.md'), {'2026-06-01': 3, '2026-06-02': 1})
        self.assertEqual(self.activity('未发布.md'), {})

    def test_follows_renames_but_counts_only_content_changes(self):
        text = '第一节\n第二节\n第三节\n'
        self.commit('2026-06-01T00:00:00Z', {'旧稿.md': text})
        (self.docs / '旧稿.md').rename(self.docs / '修订.md')
        self.commit('2026-06-02T00:00:00Z', {})
        (self.docs / '修订.md').rename(self.docs / '定稿.md')
        self.commit('2026-06-03T00:00:00Z', {'定稿.md': text + '第四节\n'})
        # A complete rewrite hides this punctuation-only rename from Git.
        (self.docs / '定稿.md').rename(self.docs / '定稿？.md')
        self.commit('2026-06-04T00:00:00Z', {'定稿？.md': '全部重写'})
        self.assertEqual(self.activity('定稿？.md'), {
            '2026-06-01': 1, '2026-06-03': 1, '2026-06-04': 1,
        })

    def test_merge_commit_does_not_add_activity(self):
        self.commit('2026-06-01T00:00:00Z', {'note.md': 'first'})
        self.git('checkout', '-qb', 'topic')
        self.commit('2026-06-02T00:00:00Z', {'other.md': 'other'})
        self.git('checkout', '-q', 'main')
        self.git('merge', '--no-ff', '--no-commit', 'topic')
        self.commit('2026-06-03T00:00:00Z', {'note.md': 'changed during merge'})
        self.assertEqual(self.activity('note.md'), {'2026-06-01': 1})

    def test_missing_history_is_not_zero_activity(self):
        self.assertIsNone(self.activity('note.md'))


if __name__ == '__main__':
    unittest.main()
