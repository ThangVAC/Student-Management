declare module "email-templates" {
  import { Transporter } from "nodemailer";

  interface EmailTemplatesOptions {
    message?: {
      from?: string;
    };
    transport?: Transporter;
    send?: boolean;
    preview?: boolean;
    views?: {
      root?: string;
      options?: {
        extension?: string;
      };
    };
  }

  interface SendOptions {
    template: string;
    message: {
      to: string;
    };
    locals?: Record<string, any>;
  }

  class EmailTemplates {
    constructor(options?: EmailTemplatesOptions);
    send(options: SendOptions): Promise<any>;
  }

  export = EmailTemplates;
}
