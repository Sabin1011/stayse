export class HostAccountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HostAccountError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HostAccountAlreadyExistsError extends HostAccountError {
  constructor() {
    super("A Host Account already exists for this user");
    this.name = "HostAccountAlreadyExistsError";
  }
}