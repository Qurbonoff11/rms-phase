import { motion } from "framer-motion";
import { formatMoney } from "../../utils/formatMoney";

export default function ProductCard({ product }) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      className="relative mt-10 rounded-2xl bg-surface p-4 pt-14 text-center shadow-lg shadow-black/40"
    >
      {product.imageUrl && (
        <img
          src={product.imageUrl}
          alt={product.name}
          className="absolute -top-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full object-cover drop-shadow-xl"
        />
      )}
      <h3 className="truncate font-semibold">{product.name}</h3>
      <p className="mt-1 font-bold">{formatMoney(product.price)}</p>
      <p
        className={`mt-2 text-xs ${product.isAvailable ? "text-green-400" : "text-accent"}`}
      >
        {product.isAvailable ? "Mavjud" : "Tugagan"}
      </p>
    </motion.article>
  );
}
