
import { Router, type RequestHandler } from "express";
import { authenticate, type AuthContext } from "../middlewares/auth.middleware";

const router = Router();

const getAuthenticatedUser: RequestHandler = (_req, res) => {
  const auth = res.locals.auth as AuthContext;

  res.status(200).json({
    success: true,
    message: "JWT verified successfully.",
    user: {
      id: auth.userId,
    },
  });
};

router.get("/me", authenticate, getAuthenticatedUser);

export default router;
