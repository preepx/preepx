import axios from "axios";

const qapi = axios.create({
  baseURL: import.meta.env.VITE_QAPI_URL || "http://localhost:8000/api",
});

export default qapi;
