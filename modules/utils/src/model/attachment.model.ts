export class Attachment {
  constructor(
    public data: Uint8Array,
    public filename: string,
    public folderPath: string,
  ) {}
}
