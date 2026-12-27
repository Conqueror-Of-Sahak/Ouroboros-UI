#pragma once
// Lifecycle notifications only. Playback/file I/O runs on the audio worker;
// the vanilla music manager is touched only via game-thread SKSE tasks.
namespace FUI::OuroborosAudio {
void Initialize();
void MainMenu(bool opening);
void PreLoadGame();
void PostLoadGame(bool success);
void NewGame();
}
