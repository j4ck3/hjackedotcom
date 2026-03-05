import React from "react";
import { Composition } from "remotion";
import { ProjectsText } from "./ProjectsText";

export const Root: React.FC = () => {
  return (
    <Composition
      id="ProjectsText"
      component={ProjectsText}
      durationInFrames={90}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
