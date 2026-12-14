import '@penpot/plugin-types';

declare module '@penpot/plugin-types' {
  interface TextPath {
    d: string;
    mode?: 'follow' | 'envelope';
    startOffset?: number;
    flip?: boolean;
  }

  interface Text {
    textPath: TextPath | null;
  }
}
