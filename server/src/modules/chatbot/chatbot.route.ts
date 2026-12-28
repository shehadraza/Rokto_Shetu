
import { Router } from "express";
import { chatWithGemini } from "./chatbot.controller";

const chatbotRouter = Router();

chatbotRouter.post("/", chatWithGemini);

export default chatbotRouter;
