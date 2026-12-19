declare module "pdfmake" {
  const pdfmake: {
    addFonts(fonts: Record<string, unknown>): void;
    createPdf(docDefinition: unknown): {
      getBuffer(): Promise<Buffer>;
      write(path: string): Promise<unknown>;
    };
    setLocalAccessPolicy(policy: (path: string) => boolean): void;
  };
  export default pdfmake;
}

declare module "pdfmake/fonts/Roboto" {
  const Roboto: Record<string, unknown>;
  export = Roboto;
}
