declare module "@capacitor/filesystem" {
  export const Filesystem: {
    downloadFile: (options: {
      url: string;
      path: string;
      directory: Directory;
    }) => Promise<{ uri: string }>;
  };
  export enum Directory {
    Cache = "CACHE",
    Data = "DATA",
    Documents = "DOCUMENTS",
    External = "EXTERNAL",
    ExternalStorage = "EXTERNAL_STORAGE",
  }
}
