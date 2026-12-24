// 构建并把 dist/ 提交到 gh-pages 分支；加 --push 推送到 GitHub
import { execFileSync, execSync } from 'node:child_process'; import { writeFileSync, rmSync } from 'node:fs'; import { resolve } from 'node:path';
const env = { ...process.env, GIT_INDEX_FILE: resolve('.git/pages-index') }, git = (a, o = {}) => execFileSync('git', a, { encoding: 'utf8', ...o }).trim();
execSync('npx vite build', { stdio: 'inherit' }); writeFileSync('dist/.nojekyll', ''); rmSync('.git/pages-index', { force: true });
git(['--git-dir=' + resolve('.git'), '--work-tree=' + resolve('dist'), 'add', '-A', '.'], { env, cwd: 'dist' }); const tree = git(['write-tree'], { env }); let parent = ''; try { parent = git(['rev-parse', '-q', '--verify', 'refs/heads/gh-pages']); } catch {}
if (parent && git(['rev-parse', parent + '^{tree}']) === tree) console.log('内容没有变化'); else { const c = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', 'Deploy site\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>']); git(['update-ref', 'refs/heads/gh-pages', c]); console.log('gh-pages →', c.slice(0, 8)); }
rmSync('.git/pages-index', { force: true }); if (process.argv.includes('--push')) execFileSync('git', ['push', 'origin', 'gh-pages'], { stdio: 'inherit' });
