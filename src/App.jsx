import { useState, useMemo, useCallback } from "react";
import { Excalidraw, MainMenu, WelcomeScreen } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

const STORAGE_KEY = "sketchboard_excalidraw";

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Failed to load saved data:", e);
  }
  return null;
}

function App() {
  const [excalidrawAPI, setExcalidrawAPI] = useState(null);

  const savedData = useMemo(() => loadSavedData(), []);

  const debouncedSave = useMemo(() => {
    let timer;
    return (elements, appState) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const data = {
            elements: elements.filter((el) => !el.isDeleted),
            appState: {
              viewBackgroundColor: appState.viewBackgroundColor,
              theme: appState.theme,
            },
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
          console.error("Failed to save:", e);
        }
      }, 300);
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Excalidraw
        excalidrawAPI={(api) => setExcalidrawAPI(api)}
        initialData={{
          elements: savedData?.elements || [],
          appState: {
            ...(savedData?.appState || {}),
          },
        }}
        langCode="zh-CN"
        onChange={debouncedSave}
      >
        <WelcomeScreen>
          <WelcomeScreen.Center>
            <WelcomeScreen.Center.Logo>
              <span style={{ fontSize: 28, fontWeight: 700 }}>
                SketchBoard
              </span>
            </WelcomeScreen.Center.Logo>
            <WelcomeScreen.Center.Heading>
              产品创意草图白板
            </WelcomeScreen.Center.Heading>
          </WelcomeScreen.Center>
        </WelcomeScreen>
        <MainMenu>
          <MainMenu.DefaultItems.LoadScene />
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.ToggleTheme />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
        </MainMenu>
      </Excalidraw>
    </div>
  );
}

export default App;
