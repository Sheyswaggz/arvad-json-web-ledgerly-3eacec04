// The part of nodemailer's API the email adapter uses (nodemailer ships no types).
declare module "nodemailer" {
  interface Transport {
    sendMail(message: {
      from: string;
      to: string;
      subject: string;
      text: string;
      html?: string;
    }): Promise<unknown>;
  }
  const nodemailer: { createTransport(url: string): Transport };
  export default nodemailer;
}
