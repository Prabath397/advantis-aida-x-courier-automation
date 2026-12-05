# Upload ProjectCourier to GitHub

This guide walks through creating a GitHub repository and uploading this project from Windows with Git Bash. You do not need to upload `.env.local`; it contains private credentials and is excluded from Git.

## Before you start

1. Install **Git for Windows** from [git-scm.com](https://git-scm.com/download/win). During setup, the default options are fine. Git Bash is included.
2. Create or sign in to your account at [github.com](https://github.com).
3. Keep the project folder on your computer at `C:\Users\Prabath\OneDrive\Desktop\projectcourier`.

## Part 1: Create an empty GitHub repository

1. Sign in to GitHub.
2. Click the **+** button in the top right, then click **New repository**.
3. Enter a repository name, for example `projectcourier`.
4. Choose **Private** while the project contains unfinished features or demo data. You can change visibility later in repository settings.
5. Leave **Add a README**, **.gitignore**, and **license** unchecked. This project already has those files.
6. Click **Create repository**.
7. Keep the new repository page open. GitHub shows a repository address like `https://github.com/YOUR-USERNAME/projectcourier.git`. Copy that address for Part 3.

## Part 2: Open Git Bash in the project folder

1. Open File Explorer and go to `C:\Users\Prabath\OneDrive\Desktop\projectcourier`.
2. Right-click an empty area inside the folder.
3. Click **Open Git Bash here**. If that option is missing, open Git Bash from the Start menu and run:

```bash
cd /c/Users/Prabath/OneDrive/Desktop/projectcourier
```

Confirm that you are in the right folder:

```bash
pwd
```

The result should end with `/projectcourier`.

## Part 3: Check that secrets are excluded

Run:

```bash
git check-ignore -v .env.local
git status --short
```

The first command should show `.env.local` is ignored by `.gitignore`. In the status output, make sure `.env.local` does **not** appear. The project may show many files beginning with `??`; that is normal before the first commit.

If `.env.local` appears in `git status`, stop here. Do not continue or upload it. Confirm `.gitignore` contains:

```gitignore
.env
.env.*
!.env.example
```

Then run `git status --short` again. `.env.example` is safe to upload because its secret values are blank.

## Part 4: Make your first commit

Copy and run these commands one at a time in Git Bash:

```bash
git init -b main
git add .
git status --short
```

Review the file list. Check again that `.env.local`, `node_modules`, and `.next` are not listed. If they are absent, save the project snapshot:

```bash
git commit -m "Prepare ProjectCourier project"
```

If Git asks you to identify yourself, set the name and email shown on your GitHub account, then repeat the commit command:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Part 5: Connect the GitHub repository and upload

Replace `YOUR-USERNAME` with your GitHub username. If you chose a different repository name, replace `projectcourier` too.

```bash
git remote add origin https://github.com/YOUR-USERNAME/projectcourier.git
git remote -v
git push -u origin main
```

GitHub may open a browser window so you can sign in. Follow its prompts. When the push finishes, refresh the GitHub repository page; your project files should appear there.

If Git says `remote origin already exists`, inspect it first:

```bash
git remote -v
```

If it points to the correct repository, continue with `git push -u origin main`. If it points somewhere else, change it to the correct address:

```bash
git remote set-url origin https://github.com/YOUR-USERNAME/projectcourier.git
git push -u origin main
```

## Upload future changes

After editing the project, open Git Bash in the project folder and run:

```bash
git status
git add .
git status
git commit -m "Describe your change"
git push
```

Use a short message that describes the change, for example `Fix pickup date parsing`.

## Important security note

- Never upload `.env.local`, Gmail OAuth secrets, API keys, database passwords, or real customer email data.
- Before every `git commit`, inspect `git status` and confirm private files are absent.
- If a secret is ever committed or pushed, deleting the file later is not enough. Rotate that credential with its provider immediately, then clean the Git history before sharing the repository.
- The repository includes fictional demo couriers and sample operational records. They are not real courier identities or verified real-world service coverage.

## Quick Git command meanings

| Command | What it does |
| --- | --- |
| `git status` | Shows changed, new, and staged files |
| `git add .` | Selects project changes for the next commit |
| `git commit -m "message"` | Saves a named snapshot on your computer |
| `git push` | Uploads committed snapshots to GitHub |
| `git pull` | Downloads and merges changes from GitHub |
| `git remote -v` | Shows which GitHub repository is connected |
