#!/usr/bin/env bash
# Initialize the first administrator through the container's loopback interface.
set -euo pipefail
if [[ ${1:-} == --stdin ]]; then
  IFS= read -r email
  IFS= read -r password
else
  read -r -p 'Administrator email: ' email
  read -r -s -p 'New administrator password: ' password
  printf '\n'
fi
[[ -n "$email" && ${#password} -ge 12 ]] || { echo 'Enter an email and a password of at least 12 characters.' >&2; exit 1; }
printf '%s\n%s\n' "$email" "$password" |
  docker compose exec -T app node --input-type=module -e '
    let input = ""; for await (const chunk of process.stdin) input += chunk;
    const [email,password] = input.split("\n");
    const response = await fetch("http://127.0.0.1:3000/api/users/first-register", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({email,password}),
    });
    if (!response.ok) throw Error("First registration returned HTTP " + response.status);
    console.log("First administrator created.");'
