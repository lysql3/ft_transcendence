# Manual browser testing checklist

## Set up your browsers

- Open the same app address in each browser. The defaults are `http://localhost:5173` for development and `https://localhost` for local production.
- Sign in as **A** in Chrome and **B** in Firefox, or use separate browser profiles. Regular tabs in the same profile share a login. Use a third profile and account **C** for room limits and message privacy checks.
- Use test accounts with inboxes you can open for the email code checks. **Continue with GitHub** also needs GitHub sign-in configured for that app address.
- Use real Judge0 to check code execution and custom input. In mock mode, you can set accepted or wrong-answer verdicts and check whether the app saves the result and updates the user's progress. [Mock Judge0 controls](README.md#simulate-verdicts-and-output)

## One browser

### Account and settings

- [ ] **Guest access.** Open the home page signed out, then visit `/dashboard` directly. The home page loads and the dashboard sends you to login.
- [ ] **Sign-up validation.** Enter a weak password or a mismatched confirmation. The form explains the issue and lets you correct it. Sign up with valid details and complete the email check if enabled. The dashboard opens.
- [ ] **Log in and out.** Try a wrong password, then sign in correctly and refresh the dashboard. The wrong password shows an error and a valid login survives the refresh. Use **Log out** and revisit `/dashboard` to check that login is required again.
- [ ] **Email code.** Enter a wrong six-digit code first. You should stay on the verification screen. In another tab of the same profile, try `/dashboard` before completing verification. Finish with the correct code, then check that the dashboard opens. In a fresh sign-in, let the code expire, request a new one, and check that the old code is rejected. Restart sign-in if the whole verification attempt has expired.
- [ ] **GitHub sign-in.** Use **Continue with GitHub**, complete the email check, and choose a username if prompted. Log out and use the same GitHub account again. You should return to the same app account.
- [ ] **Edit your profile.** In **Settings**, update your username and bio and upload a small PNG or JPEG. Open **Profile** and refresh. The new details and avatar should still appear.
- [ ] **Appearance and keyboard.** Change the theme, refresh, and check that it stays selected in that browser. Try signing in and opening the main menus with Tab and Enter, then repeat at a narrow window width.
- [ ] **Leaderboard.** Open **Leaderboard** and check that rank and player names load. If there are multiple pages, switch pages and check that the displayed ranks change.

### Practice challenges

- [ ] **Search and browse.** In **Challenges**, search for `Even or Odd`, clear the search, try the **Math** tag, and toggle the title sort. Scroll the unfiltered list to load more entries if fixtures are available. Search for a nonsense title to check the empty state.
- [ ] **Run the visible test.** Open **Even or Odd**, choose Python, and paste the solution below. Leave **Custom input** blank and click **Run code**. The visible test should pass.
- [ ] **Run a custom test with real Judge0.** Enter `7` in **Custom input** and run again. The output should be `odd`.
- [ ] **Submit a wrong answer with real Judge0.** Replace the solution with `print("even")`. The visible test still passes when **Custom input** is blank. **Submit** should report a wrong answer because the hidden tests also include odd numbers.
- [ ] **Submit a correct answer.** Restore the solution and click **Submit**. The result should be accepted. Check that the challenge is marked solved when you revisit the catalog.
- [ ] **Check saved progress with the mock judge.** Use an unsolved challenge and note **Challenges Solved** and **Total XP** on **Profile**. With the mock set to `wrong_answer`, submit and refresh Profile. Both totals should stay the same. Switch the mock to `accepted`, submit again, and refresh Profile. The solved count should increase by one and total XP by 100. Submit the same challenge again and check that those totals stay steady.

```python
print("even" if int(input()) % 2 == 0 else "odd")
```

## Two browsers

### Friends, chat, and notifications

- [ ] **Separate logins.** Log out as A and refresh B's dashboard. B should still be signed in. Sign A back in before the remaining checks.
- [ ] **Decline a request.** A sends B a request through **Friends** → **Add friend**. B opens **Friends** → **Requests** and declines. The request should disappear from B's Requests list.
- [ ] **Add a friend.** A opens **Friends** → **Add friend** and enters B's username. B checks the notification bell and **Friends** → **Requests**, then accepts. Both accounts should see each other in **Friends**.
- [ ] **View another profile.** From B's Friends list, use **Show profile** for A. Check that A's username, avatar, and bio appear. If A changes the bio, refresh B's profile view to see the change.
- [ ] **Chat live.** Open the conversation on both sides. Send a short message from A and a reply from B. Both should arrive without refreshing. Close B's chat panel and send another message. B should see an unread indicator until they open the chat.
- [ ] **Recover chat history.** Close B's app tabs, send a distinct message from A, then reopen B's browser and the conversation. The missed message should appear once in the conversation history.
- [ ] **Clear notifications.** On B, use **Mark all as read** and refresh. The old items should remain read. Keep A and B as friends for the room invite check.

### Arena lobby and match

Between scenarios, have the host close a waiting room or end an active match before creating a fresh one.

- [ ] **Invite into a private room.** A clicks **Create Room**, chooses **Private**, and creates it. B refreshes **Public Rooms** to confirm the room is hidden there. A invites B from the lobby. B accepts the **Room invitation** in the bell menu. Both should see the same two players in the lobby.
- [ ] **Join by code or public list.** In a fresh room, copy A's room code and enter it in B's **Join Room** form. Try an invalid code first and check the error. Repeat with a public room and join it from **Public Rooms** after refreshing that list.
- [ ] **Leave or close a waiting room.** B clicks **Leave Room**. A's player list should update. B rejoins, then A clicks **Close Room**. Both should return to the dashboard.
- [ ] **Start a match.** Create a fresh room with **Even or Odd** selected. Check that A's **Start Coding** button is disabled with one player. After B joins, only A can start. Both browsers should open **Room Match** and show the same challenge and roughly the same time remaining.
- [ ] **Return to a match.** While a match is still active, refresh B's match page or go to the dashboard and choose **Return to room**. B should get the same challenge and remaining time.
- [ ] **Win by solving.** With real Judge0, have B submit `print("even")` first. The match should stay open. Then A submits the correct solution above. Both browsers should show A as the winner. Use **Back to dashboard** and check that both players can enter a new room.
- [ ] **Finish without a solve.** Start a fresh one-minute match and let time run out. Both browsers should show a finished match with no winner. In separate matches, try the host's **End Match** and the guest's **Forfeit**. Ending shows no winner. In a two-player room, a forfeit awards the win to the remaining player.
- [ ] **Remove a friend after testing invites.** A uses **Remove friend** and confirms. Refresh both Friends lists and check that the friendship is gone on both sides. Keep the friendship for the third-browser invitation check or add B again first.

## Optional third browser

- [ ] **Room capacity.** A creates a two-player room. B and C try joining at nearly the same time. Exactly one guest should get the last seat, and the other should see that the room is full.
- [ ] **Three-player match.** A creates a room with room for three. B and C join. Check that all three see the same roster, challenge, timer, and final winner. With real Judge0, let two players submit correct solutions close together and check that every browser shows the same single winner.
- [ ] **Check visibility from outside the room.** With C signed in, have A invite only B to a fresh two-player room and send B a direct message. The invite and message should reach B only. After A and B start the match, open its URL as C. C should see that the match is unavailable.

The dashboard's **Recent Result** and the profile **Match History** show sample data in this checkout. Check the actual result on the live **Room Match** screen. Friend online status is currently available through the backend only.
